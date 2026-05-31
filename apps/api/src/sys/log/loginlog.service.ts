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
}
