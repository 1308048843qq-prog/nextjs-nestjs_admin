import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class FileGroupService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: any) {
    return this.prisma.sysFileGroup.create({
      data: dto,
    });
  }

  async findAll(query?: { name?: string }) {
    const where: any = {};
    if (query?.name) {
      where.name = { contains: query.name };
    }
    return this.prisma.sysFileGroup.findMany({
      where,
      orderBy: { sort: "asc" },
    });
  }

  async findOne(id: number) {
    const group = await this.prisma.sysFileGroup.findUnique({
      where: { id },
    });
    if (!group) {
      throw new NotFoundException("文件分组未找到");
    }
    return group;
  }

  async update(id: number, dto: any) {
    await this.findOne(id);
    return this.prisma.sysFileGroup.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.sysFileGroup.delete({
      where: { id },
    });
  }
}
