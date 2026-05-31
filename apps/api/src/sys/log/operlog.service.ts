import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class OperLogService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    title: string;
    businessType: number;
    method: string;
    requestMethod: string;
    operName: string;
    operUrl: string;
    operIp: string;
    operParam?: string;
    jsonResult?: string;
    status: number;
    errorMsg?: string;
    costTime?: bigint;
  }) {
    return this.prisma.sysOperLog.create({ data });
  }

  async findAll(
    title?: string,
    operName?: string,
    status?: number,
    page: number = 1,
    pageSize: number = 10,
  ) {
    const where: any = {};
    if (title) {
      where.title = { contains: title };
    }
    if (operName) {
      where.operName = { contains: operName };
    }
    if (status !== undefined) {
      where.status = status;
    }

    const skip = (page - 1) * pageSize;
    const [list, total] = await Promise.all([
      this.prisma.sysOperLog.findMany({
        where,
        orderBy: { operTime: "desc" },
        skip,
        take: pageSize,
      }),
      this.prisma.sysOperLog.count({ where }),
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
    return this.prisma.sysOperLog.delete({ where: { id } });
  }

  async clean() {
    await this.prisma.sysOperLog.deleteMany();
    return { success: true };
  }
}
