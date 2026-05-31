import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { SystemConfigService } from "./system-config.service";
import { maskSecrets, preserveSecrets } from "./config.defaults";
import type { JsonObject } from "./config.types";

@Injectable()
export class ConfigService {
  constructor(
    private prisma: PrismaService,
    private systemConfig: SystemConfigService,
  ) {}

  async findAll() {
    const list = await this.prisma.sysConfigGroup.findMany({
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
    return list.map((item) => ({
      ...item,
      // GET 回显时密文掩码，避免私钥/密码经管理端泄露
      configValues: maskSecrets(item.groupCode, this.safeParse(item.configValues)),
    }));
  }

  async findByCode(groupCode: string) {
    const item = await this.prisma.sysConfigGroup.findUnique({
      where: { groupCode },
    });
    if (!item) {
      throw new NotFoundException(`Config group '${groupCode}' not found`);
    }
    return {
      ...item,
      configValues: maskSecrets(groupCode, this.safeParse(item.configValues)),
    };
  }

  async updateByCode(
    groupCode: string,
    values: unknown,
    groupName?: string,
    remark?: string,
    status?: number,
    sort?: number,
  ) {
    const item = await this.prisma.sysConfigGroup.findUnique({
      where: { groupCode },
    });
    if (!item) {
      throw new NotFoundException(`Config group '${groupCode}' not found`);
    }

    // 保存时保留密文：传入仍为掩码/空的密文字段沿用旧值，绝不覆盖成掩码
    const incoming: JsonObject =
      typeof values === "string"
        ? this.safeParse(values)
        : ((values ?? {}) as JsonObject);
    const existing = this.safeParse(item.configValues);
    const merged = preserveSecrets(groupCode, incoming, existing);

    const updated = await this.prisma.sysConfigGroup.update({
      where: { groupCode },
      data: {
        configValues: JSON.stringify(merged),
        groupName: groupName !== undefined ? groupName : undefined,
        remark: remark !== undefined ? remark : undefined,
        status: status !== undefined ? status : undefined,
        sort: sort !== undefined ? sort : undefined,
      },
    });

    // 让双层缓存失效（含跨实例广播）
    await this.systemConfig.invalidate(groupCode);

    return {
      ...updated,
      configValues: maskSecrets(groupCode, this.safeParse(updated.configValues)),
    };
  }

  private safeParse(val: string | null): JsonObject {
    if (!val) return {};
    try {
      const parsed = JSON.parse(val);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as JsonObject)
        : {};
    } catch {
      return {};
    }
  }
}
