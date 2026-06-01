import { Logger } from "@nestjs/common";
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from "@nestjs/websockets";
import { IncomingMessage } from "node:http";
import { WebSocket, Server } from "ws";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../../prisma/prisma.service";

@WebSocketGateway({ path: "/ssh" })
export class SshGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(SshGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: WebSocket, req: IncomingMessage) {
    let sshClient: any = null;
    let shellStream: any = null;

    try {
      const url = new URL(req.url || "", "http://localhost");
      const token = url.searchParams.get("token");
      const serverIdStr = url.searchParams.get("serverId");

      if (!token || !serverIdStr) {
        client.close(4001, "Token and Server ID are required");
        return;
      }

      // 1. 验证 Token 并获取租户
      const payload = this.jwtService.verify(token);
      const userId = payload.sub;
      const tenantId = payload.tenantId;

      if (!userId) {
        client.close(4002, "Invalid token");
        return;
      }

      const serverId = Number(serverIdStr);
      if (isNaN(serverId)) {
        client.close(4003, "Invalid Server ID");
        return;
      }

      // 2. 读取服务器配置（Prisma findFirst 支持租户隔离拦截）
      const sysServer = await this.prisma.sysServer.findFirst({
        where: { id: serverId, deleted: 0 },
      });

      if (!sysServer || sysServer.status !== 1) {
        client.close(4004, "Server not found or disabled");
        return;
      }

      // 3. 动态加载 ssh2
      const { Client } = require("ssh2");
      sshClient = new Client();

      client.send("\r\n正在建立与远程主机的 SSH 连接...\r\n");

      sshClient.on("ready", () => {
        client.send("连接成功，正在初始化 Shell 终端...\r\n");
        
        sshClient.shell({ term: "xterm-256color" }, (err: any, stream: any) => {
          if (err) {
            client.send(`\r\n启动 Shell 终端失败: ${err.message}\r\n`);
            client.close();
            return;
          }

          shellStream = stream;

          // 将 SSH 的输出流转发给前端 WebSocket
          stream.on("data", (data: any) => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(data);
            }
          });

          stream.on("close", () => {
            client.send("\r\nSSH 终端会话已结束。\r\n");
            client.close();
          });
        });
      });

      sshClient.on("error", (err: any) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(`\r\nSSH 连接出错: ${err.message}\r\n`);
        }
        client.close();
      });

      sshClient.on("close", () => {
        client.close();
      });

      // 4. 前端输入转发给 SSH 的输入流
      client.on("message", (message: any) => {
        try {
          const text = message.toString();
          // 约定前端调整窗口尺寸指令以 {"type":"resize","cols":80,"rows":24} 发送
          if (text.startsWith('{"type":"resize"')) {
            const data = JSON.parse(text);
            if (shellStream) {
              shellStream.setWindow(data.rows, data.cols, 0, 0);
            }
            return;
          }

          if (shellStream) {
            shellStream.write(message);
          }
        } catch (e) {
          // ignore
        }
      });

      // 5. 组装连接配置
      const connectConfig: any = {
        host: sysServer.host,
        port: sysServer.port,
        username: sysServer.username,
        readyTimeout: 10000,
      };

      if (sysServer.authType === 2) {
        connectConfig.privateKey = sysServer.privateKey || "";
        if (sysServer.passphrase) {
          connectConfig.passphrase = sysServer.passphrase;
        }
      } else {
        connectConfig.password = sysServer.password || "";
      }

      sshClient.connect(connectConfig);

      // 将实例挂在 client 上，用于 handleDisconnect 关闭连接
      (client as any).sshClient = sshClient;
      (client as any).shellStream = shellStream;

    } catch (err: any) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(`\r\n初始化连接失败: ${err.message}\r\n`);
      }
      client.close();
      if (sshClient) {
        sshClient.end();
      }
    }
  }

  handleDisconnect(client: WebSocket) {
    const sshClient = (client as any).sshClient;
    const shellStream = (client as any).shellStream;

    if (shellStream) {
      shellStream.end();
    }
    if (sshClient) {
      sshClient.end();
      this.logger.log("SSH client connection closed on WebSocket disconnect");
    }
  }
}
