import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { CreateRiskDto, UpdateRiskDto, QueryRiskDto } from "./dto/risk.dto";

@Injectable()
export class ProjectRiskService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectRisk;
  }

  protected readonly notFoundMessage = "风险不存在";

  async list(query: QueryRiskDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.status !== undefined) where.status = query.status;
    if (query.title) where.title = { contains: query.title };
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ level: "desc" }, { createdAt: "desc" }],
    });
    result.items = await enrichUserNames(this.prisma, result.items, ["ownerId"]);
    return result;
  }

  async create(dto: CreateRiskDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");
    const risk = await this.prisma.projectRisk.create({
      data: {
        projectId: dto.projectId,
        title: dto.title,
        category: dto.category ?? null,
        probability: dto.probability ?? 2,
        impact: dto.impact ?? 2,
        level: dto.level ?? 2,
        status: dto.status ?? 0,
        strategy: dto.strategy ?? null,
        ownerId: dto.ownerId ?? null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "risk.create",
      targetType: "risk",
      targetId: risk.id,
      detail: { title: dto.title },
    });
    return risk;
  }

  async update(id: number, dto: UpdateRiskDto) {
    await this.findOneOrThrow(id);
    const data: Record<string, unknown> = { ...dto };
    if (dto.dueDate !== undefined) data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    delete (data as { projectId?: number }).projectId;
    return this.prisma.projectRisk.update({ where: { id }, data });
  }

  async remove(id: number) {
    const risk = await this.findOneOrThrow<{ projectId: number }>(id);
    await this.prisma.projectRisk.delete({ where: { id } });
    await this.activity.record({
      projectId: risk.projectId,
      action: "risk.remove",
      targetType: "risk",
      targetId: id,
    });
    return { id };
  }
}

/** 批量补全用户姓名（owner/assignee 等）：返回带 `${field}Name` 的新数组 */
export async function enrichUserNames(
  prisma: PrismaService,
  items: Array<Record<string, unknown>>,
  fields: string[],
) {
  if (items.length === 0) return items;
  const ids = new Set<number>();
  for (const it of items) {
    for (const f of fields) {
      const v = it[f];
      if (typeof v === "number") ids.add(v);
    }
  }
  if (ids.size === 0) return items;
  const users = await prisma.sysUser.findMany({
    where: { id: { in: Array.from(ids) } },
    select: { id: true, username: true, nickname: true },
  });
  const map = new Map(users.map((u) => [u.id, u.nickname || u.username]));
  return items.map((it) => {
    const out = { ...it };
    for (const f of fields) {
      const v = it[f];
      out[`${f}Name`] = typeof v === "number" ? (map.get(v) ?? null) : null;
    }
    return out;
  });
}
