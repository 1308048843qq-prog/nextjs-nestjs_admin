import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from "@nestjs/websockets";
import { IncomingMessage } from "node:http";
import { WebSocket, Server } from "ws";
import { JwtService } from "@nestjs/jwt";
import { ChatService } from "./chat.service";
import { RequestContext } from "../../common/context/request-context";

@WebSocketGateway({ path: "/chat" })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  static readonly clients = new Map<number, { socket: WebSocket; tenantId: number }>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly chatService: ChatService,
  ) {}

  // 静态推送方法，解耦 HTTP 路由触发实时推送
  static sendToUser(userId: number, event: string, data: any): boolean {
    const client = ChatGateway.clients.get(userId);
    if (client && client.socket.readyState === 1) { // OPEN
      client.socket.send(JSON.stringify({ event, data }));
      return true;
    }
    return false;
  }

  // 推送未读计数（notice + chat）
  private async pushUnreadCount(userId: number, tenantId: number) {
    try {
      const unreadNotice = await this.chatService.prisma.sysUserNotice.count({
        where: { userId, isRead: 0, notice: { deleted: 0, status: 1 } },
      });
      const unreadChat = await this.chatService.prisma.sysChatMessage.count({
        where: { receiverId: userId, isRead: 0 },
      });
      ChatGateway.sendToUser(userId, "unread", { noticeCount: unreadNotice, chatCount: unreadChat });
    } catch (e) { /* ignore */ }
  }

  async handleConnection(client: WebSocket, req: IncomingMessage) {
    try {
      const url = new URL(req.url || "", "http://localhost");
      const token = url.searchParams.get("token");

      if (!token) {
        client.close(4001, "Token required");
        return;
      }

      const payload = this.jwtService.verify(token);
      const userId = payload.sub;
      const tenantId = payload.tenantId;

      if (!userId) {
        client.close(4002, "Invalid token");
        return;
      }

      (client as any).userId = userId;
      (client as any).tenantId = tenantId;
      ChatGateway.clients.set(userId, { socket: client, tenantId });

      console.log(`Socket Client Connected: User ID ${userId}, Tenant ID ${tenantId}`);
    } catch (err) {
      client.close(4003, "Authentication failed");
    }
  }

  handleDisconnect(client: WebSocket) {
    const userId = (client as any).userId;
    if (userId) {
      ChatGateway.clients.delete(userId);
      console.log(`Socket Client Disconnected: User ID ${userId}`);
    }
  }

  @SubscribeMessage("private_msg")
  async handlePrivateMessage(client: WebSocket, payloadStr: string) {
    const senderId = (client as any).userId;
    const tenantId = (client as any).tenantId;
    if (!senderId) return;

    try {
      const payload = typeof payloadStr === "string" ? JSON.parse(payloadStr) : payloadStr;
      const receiverId = payload.receiverId;
      const content = payload.content;

      // 发信前检查拉黑状态
      const isBlocked = await this.chatService.checkBlocked(senderId, receiverId);
      if (isBlocked) {
        client.send(JSON.stringify({ event: "error", data: "您已被对方拉黑或您已拉黑对方" }));
        return;
      }

      const ctx = { userId: senderId, tenantId, deptId: 0, dataScope: 1, authorizedDeptIds: [], isSuperAdmin: false };
      await RequestContext.run(ctx, async () => {
        const msg = await this.chatService.savePrivateMessage(
          senderId,
          receiverId,
          content,
        );

        const sendData = JSON.stringify({
          event: "private_msg",
          data: msg,
        });

        const receiverClient = ChatGateway.clients.get(receiverId);
        if (receiverClient && receiverClient.tenantId === tenantId) {
          receiverClient.socket.send(sendData);
          // 推送未读计数给接收者
          this.pushUnreadCount(receiverId, tenantId);
        }
        client.send(sendData);
      });
    } catch (e) {
      // ignore
    }
  }

  @SubscribeMessage("ping")
  handlePing(client: WebSocket) {
    client.send(JSON.stringify({ event: "pong", data: "pong" }));
  }

  @SubscribeMessage("group_msg")
  async handleGroupMessage(client: WebSocket, payloadStr: string) {
    const senderId = (client as any).userId;
    const tenantId = (client as any).tenantId;
    if (!senderId) return;

    try {
      const payload = typeof payloadStr === "string" ? JSON.parse(payloadStr) : payloadStr;
      const groupId = payload.groupId;
      const content = payload.content;

      const ctx = { userId: senderId, tenantId, deptId: 0, dataScope: 1, authorizedDeptIds: [], isSuperAdmin: false };
      await RequestContext.run(ctx, async () => {
        // 校验是否禁言
        const isMuted = await this.chatService.checkMuted(groupId, senderId);
        if (isMuted) {
          client.send(JSON.stringify({ event: "error", data: "您已被群主或管理员禁言" }));
          return;
        }

        const msg = await this.chatService.saveGroupMessage(
          senderId,
          groupId,
          content,
        );

        const members = await this.chatService.getGroupMembers(groupId);

        const sendData = JSON.stringify({
          event: "group_msg",
          data: msg,
        });

        for (const member of members) {
          const memberClient = ChatGateway.clients.get(member.userId);
          if (memberClient) {
            memberClient.socket.send(sendData);
            if (member.userId !== senderId) {
              this.pushUnreadCount(member.userId, tenantId);
            }
          }
        }
      });
    } catch (e) {
      // ignore
    }
  }
}
