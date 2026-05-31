import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class LoginLogService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    username: string;
    ipaddr: string;
    loginLocation?: string;
    browser?: string;
    os?: string;
    status: number; // 0-成功 1-失败
    msg?: string;
  }) {
    return this.prisma.sysLoginLog.create({ data });
  }

  async findAll(
    username?: string,
    ipaddr?: string,
    status?: number,
    page: number = 1,
    pageSize: number = 10,
  ) {
    const where: any = {};
    if (username) {
      where.username = { contains: username };
    }
    if (ipaddr) {
      where.ipaddr = { contains: ipaddr };
    }
    if (status !== undefined) {
      where.status = status;
    }

    const skip = (page - 1) * pageSize;
    const [list, total] = await Promise.all([
      this.prisma.sysLoginLog.findMany({
        where,
        orderBy: { loginTime: "desc" },
        skip,
        take: pageSize,
      }),
      this.prisma.sysLoginLog.count({ where }),
    ]);

    return {
      items: list,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async remove(id: number) {
    return this.prisma.sysLoginLog.delete({ where: { id } });
  }

  async clean() {
    await this.prisma.sysLoginLog.deleteMany();
    return { success: true };
  }

  private async getIpLocation(ip: string): Promise<string> {
    if (
      !ip ||
      ip === "127.0.0.1" ||
      ip === "::1" ||
      ip.startsWith("192.168.") ||
      ip.startsWith("10.") ||
      ip.startsWith("172.16.") ||
      ip.startsWith("::ffff:127.0.0.1") ||
      ip.startsWith("::ffff:192.168.") ||
      ip.startsWith("::ffff:10.") ||
      ip.startsWith("::ffff:172.16.")
    ) {
      return "内网IP";
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 800);

      const response = await fetch(`http://ip-api.com/json/${ip}?lang=zh-CN`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        if (data && data.status === "success") {
          const region = data.regionName || "";
          const city = data.city || "";
          if (region === city) return region || "未知位置";
          return `${region}${city}`;
        }
      }
    } catch {
      /* ignore */
    }

    return "未知位置";
  }

  async recordLogin(params: {
    username: string;
    ipaddr: string;
    browser?: string;
    os?: string;
    status: number; // 0-成功 1-失败
    msg?: string;
  }) {
    const location = await this.getIpLocation(params.ipaddr).catch(() => "未知位置");
    return this.prisma.sysLoginLog.create({
      data: {
        username: params.username,
        ipaddr: params.ipaddr,
        loginLocation: location,
        browser: params.browser,
        os: params.os,
        status: params.status,
        msg: params.msg,
      },
    });
  }
}
