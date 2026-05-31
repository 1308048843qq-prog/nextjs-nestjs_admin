import { Injectable, ConflictException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { StorageService } from "../../storage/storage.service";

@Injectable()
export class FileConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // 对外返回脱敏：隐藏 secretKey 明文，避免存储密钥泄漏
  private sanitize<T extends { secretKey?: string | null }>(config: T): T {
    if (config && config.secretKey) {
      return { ...config, secretKey: "******" };
    }
    return config;
  }

  async create(dto: any) {
    if (dto.master === 1) {
      await this.clearOtherMaster();
    }
    const created = await this.prisma.sysFileConfig.create({
      data: dto,
    });
    if (dto.master === 1) {
      await this.storage.reload();
    }
    return this.sanitize(created);
  }

  async findAll(page: number, pageSize: number, query?: { name?: string; storageType?: string; status?: number }) {
    const where: any = {};
    if (query?.name) {
      where.name = { contains: query.name };
    }
    if (query?.storageType) {
      where.storageType = query.storageType;
    }
    if (query?.status !== undefined) {
      where.status = query.status;
    }

    const [list, total] = await Promise.all([
      this.prisma.sysFileConfig.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.sysFileConfig.count({ where }),
    ]);

    return { list: list.map((c) => this.sanitize(c)), total };
  }

  async findOne(id: number) {
    const config = await this.prisma.sysFileConfig.findUnique({
      where: { id },
    });
    if (!config) {
      throw new NotFoundException("存储配置未找到");
    }
    return this.sanitize(config);
  }

  async update(id: number, dto: any) {
    await this.findOne(id);
    if (dto.master === 1) {
      await this.clearOtherMaster();
    }
    const updated = await this.prisma.sysFileConfig.update({
      where: { id },
      data: dto,
    });
    await this.storage.reload();
    return this.sanitize(updated);
  }

  async remove(id: number) {
    await this.findOne(id);
    const deleted = await this.prisma.sysFileConfig.delete({
      where: { id },
    });
    await this.storage.reload();
    return this.sanitize(deleted);
  }

  async changeStatus(id: number, status: number) {
    await this.findOne(id);
    const updated = await this.prisma.sysFileConfig.update({
      where: { id },
      data: { status },
    });
    await this.storage.reload();
    return this.sanitize(updated);
  }

  async setMaster(id: number) {
    await this.findOne(id);
    await this.clearOtherMaster();
    const updated = await this.prisma.sysFileConfig.update({
      where: { id },
      data: { master: 1 },
    });
    await this.storage.reload();
    return this.sanitize(updated);
  }

  private async clearOtherMaster() {
    // updateMany 经拦截器注入 tenantId，仅在当前租户内取消其它主配置(不跨租户)
    await this.prisma.sysFileConfig.updateMany({
      where: { master: 1 },
      data: { master: 0 },
    });
  }
}
