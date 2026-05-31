import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { SystemConfigService } from "./system-config.service";
import { maskSecrets, preserveSecrets, CONFIG_DEFAULTS, deepMerge } from "./config.defaults";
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
    return list.map((item) => {
      const defaults = CONFIG_DEFAULTS[item.groupCode] ?? {};
      const merged = deepMerge(defaults, this.safeParse(item.configValues));
      return {
        ...item,
        configValues: maskSecrets(item.groupCode, merged),
      };
    });
  }

  async findByCode(groupCode: string) {
    const item = await this.prisma.sysConfigGroup.findUnique({
      where: { groupCode },
    });
    if (!item) {
      throw new NotFoundException(`Config group '${groupCode}' not found`);
    }
    const defaults = CONFIG_DEFAULTS[groupCode] ?? {};
    const merged = deepMerge(defaults, this.safeParse(item.configValues));
    return {
      ...item,
      configValues: maskSecrets(groupCode, merged),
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

    const defaults = CONFIG_DEFAULTS[groupCode] ?? {};
    const finalMerged = deepMerge(defaults, this.safeParse(updated.configValues));

    return {
      ...updated,
      configValues: maskSecrets(groupCode, finalMerged),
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
