import { Logger } from "@nestjs/common";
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

  private readonly logger = new Logger(ChatGateway.name);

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

      this.logger.log(`Socket client connected: userId=${userId}, tenantId=${tenantId}`);
    } catch (err) {
      client.close(4003, "Authentication failed");
    }
  }

  handleDisconnect(client: WebSocket) {
    const userId = (client as any).userId;
    if (userId) {
      const existing = ChatGateway.clients.get(userId);
      if (existing && existing.socket === client) {
        ChatGateway.clients.delete(userId);
        this.logger.log(`Socket client disconnected (safely removed): userId=${userId}`);
      } else {
        this.logger.log(`Socket client disconnected (ignored stale duplicate close): userId=${userId}`);
      }
    }
  }

  @SubscribeMessage("private_msg")
  async handlePrivateMessage(client: WebSocket, payloadStr: string) {
    const senderId = (client as any).userId;
    const tenantId = (client as any).tenantId;
    this.logger.log(`Received private message request: senderId=${senderId}, tenantId=${tenantId}`);
    if (!senderId) {
      this.logger.warn("Sender ID not found, message request rejected");
      return;
    }

    try {
      const payload = typeof payloadStr === "string" ? JSON.parse(payloadStr) : payloadStr;
      const receiverId = payload.receiverId;
      const content = payload.content;
      const msgType = payload.msgType || 1;

      this.logger.log(`Parsed message payload: receiverId=${receiverId}, contentLen=${content?.length || 0}`);

      const isBlocked = await this.chatService.checkBlocked(senderId, receiverId);
      if (isBlocked) {
        this.logger.warn(`Message blocked: block relationship exists between senderId=${senderId} and receiverId=${receiverId}`);
        client.send(JSON.stringify({ event: "error", data: "您已被对方拉黑或您已拉黑对方" }));
        return;
      }

      const ctx = { userId: senderId, tenantId, deptId: 0, dataScope: 1, authorizedDeptIds: [], isSuperAdmin: false };
      await RequestContext.run(ctx, async () => {
        const msg = await this.chatService.savePrivateMessage(
          senderId,
          receiverId,
          content,
          msgType,
        );
        this.logger.log(`Saved private message successfully: messageId=${msg.id}`);

        const sendData = JSON.stringify({
          event: "private_msg",
          data: msg,
        });

        const receiverClient = ChatGateway.clients.get(receiverId);
        if (receiverClient && receiverClient.tenantId === tenantId) {
          this.logger.log(`Pushing private message to receiverClient: userId=${receiverId}`);
          receiverClient.socket.send(sendData);
          this.pushUnreadCount(receiverId, tenantId);
        } else {
          this.logger.log(`Receiver client offline or different tenant: userId=${receiverId}, skipped real-time push`);
        }

        client.send(sendData);
      });
    } catch (e) {
      this.logger.error("Error occurred in handlePrivateMessage:", e);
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
    this.logger.log(`Received group message request: senderId=${senderId}, tenantId=${tenantId}`);
    if (!senderId) {
      this.logger.warn("Sender ID not found, group message request rejected");
      return;
    }

    try {
      const payload = typeof payloadStr === "string" ? JSON.parse(payloadStr) : payloadStr;
      const groupId = payload.groupId;
      const content = payload.content;
      const msgType = payload.msgType || 1;

      this.logger.log(`Parsed group message payload: groupId=${groupId}, contentLen=${content?.length || 0}`);

      const ctx = { userId: senderId, tenantId, deptId: 0, dataScope: 1, authorizedDeptIds: [], isSuperAdmin: false };
      await RequestContext.run(ctx, async () => {
        const isMuted = await this.chatService.checkMuted(groupId, senderId);
        if (isMuted) {
          this.logger.warn(`Group message blocked: senderId=${senderId} is muted in groupId=${groupId}`);
          client.send(JSON.stringify({ event: "error", data: "您已被群主或管理员禁言" }));
          return;
        }

        const msg = await this.chatService.saveGroupMessage(
          senderId,
          groupId,
          content,
          msgType,
        );
        this.logger.log(`Saved group message successfully: messageId=${msg.id}, groupId=${groupId}`);

        const members = await this.chatService.getGroupMembers(groupId);
        const sendData = JSON.stringify({
          event: "group_msg",
          data: msg,
        });

        let pushCount = 0;
        for (const member of members) {
          const memberClient = ChatGateway.clients.get(member.userId);
          if (memberClient) {
            memberClient.socket.send(sendData);
            pushCount++;
            if (member.userId !== senderId) {
              this.pushUnreadCount(member.userId, tenantId);
            }
          }
        }
        this.logger.log(`Group message broadcast finished: pushed to ${pushCount} online clients`);
      });
    } catch (e) {
      this.logger.error("Error occurred in handleGroupMessage:", e);
    }
  }
}
