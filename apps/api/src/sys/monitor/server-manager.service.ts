import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateServerDto } from "./dto/create-server.dto";
import { UpdateServerDto } from "./dto/update-server.dto";
import * as net from "node:net";

@Injectable()
export class ServerManagerService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page = 1, pageSize = 10, name?: string, host?: string) {
    const where: any = {};
    if (name) {
      where.name = { contains: name };
    }
    if (host) {
      where.host = { contains: host };
    }

    const [list, total] = await Promise.all([
      this.prisma.sysServer.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { sort: "asc" },
      }),
      this.prisma.sysServer.count({ where }),
    ]);

    return { list, total };
  }

  async findAllSimple() {
    return this.prisma.sysServer.findMany({
      orderBy: { sort: "asc" },
    });
  }

  async findOne(id: number) {
    const server = await this.prisma.sysServer.findUnique({
      where: { id },
    });
    if (!server) {
      throw new NotFoundException("未找到对应的服务器配置");
    }
    return server;
  }

  async create(dto: CreateServerDto) {
    return this.prisma.sysServer.create({
      data: dto as any,
    });
  }

  async update(id: number, dto: UpdateServerDto) {
    await this.findOne(id);
    return this.prisma.sysServer.update({
      where: { id },
      data: dto as any,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.sysServer.delete({
      where: { id },
    });
  }

  async batchRemove(ids: number[]) {
    const result = await this.prisma.sysServer.deleteMany({
      where: { id: { in: ids } },
    });
    return { count: result.count };
  }

  // 内部辅助方法：测试 TCP 端口是否开启
  private pingPort(host: string, port: number): Promise<boolean> {
    return new Promise((resolve) => {
      const socket = net.connect({ host, port, timeout: 3000 });
      socket.on("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.on("error", () => {
        resolve(false);
      });
      socket.on("timeout", () => {
        socket.destroy();
        resolve(false);
      });
    });
  }

  // 真实 SSH2 协议连接测试
  private sshConnectTest(server: {
    host: string;
    port: number;
    username: string;
    authType: number;
    password?: string | null;
    privateKey?: string | null;
    passphrase?: string | null;
  }): Promise<{ success: boolean; message: string }> {
    return new Promise((resolve) => {
      // 动态载入以支持依赖解析
      let Client;
      try {
        Client = require("ssh2").Client;
      } catch (err: any) {
        resolve({ success: false, message: `系统未安装 ssh2 依赖: ${err.message}` });
        return;
      }

      const conn = new Client();
      conn.on("ready", () => {
        conn.end();
        resolve({ success: true, message: "连接成功" });
      });
      conn.on("error", (err: any) => {
        resolve({ success: false, message: `连接失败: ${err.message}` });
      });

      const connectConfig: any = {
        host: server.host,
        port: server.port,
        username: server.username,
        readyTimeout: 5000,
      };

      if (server.authType === 2) {
        connectConfig.privateKey = server.privateKey || "";
        if (server.passphrase) {
          connectConfig.passphrase = server.passphrase;
        }
      } else {
        connectConfig.password = server.password || "";
      }

      try {
        conn.connect(connectConfig);
      } catch (e: any) {
        resolve({ success: false, message: `连接参数错误: ${e.message}` });
      }
    });
  }

  // 测试已保存的服务器连接
  async testConnection(id: number) {
    const server = await this.findOne(id);
    const res = await this.sshConnectTest(server);
    
    // 更新最后连接时间
    if (res.success) {
      await this.prisma.sysServer.update({
        where: { id },
        data: { lastConnectTime: new Date() },
      });
    }

    return res;
  }

  // 临时参数测试连接
  async testConnectionByParams(host: string, port: number) {
    const success = await this.pingPort(host, port);
    return {
      success,
      message: success ? "连通测试成功！TCP 握手已成功建立。" : "连接失败，无法建立 TCP 握手",
    };
  }
}
