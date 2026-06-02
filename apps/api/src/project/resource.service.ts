import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { enrichUserNames } from "./risk.service";
import { CreateResourceDto, UpdateResourceDto, QueryResourceDto } from "./dto/resource.dto";

@Injectable()
export class ProjectResourceService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectResource;
  }

  protected readonly notFoundMessage = "资源投入记录不存在";

  async list(query: QueryResourceDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.userId) where.userId = query.userId;
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ createdAt: "desc" }],
    });
    result.items = await enrichUserNames(this.prisma, result.items, ["userId"]);
    return result;
  }

  async create(dto: CreateResourceDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");
    const res = await this.prisma.projectResource.create({
      data: {
        projectId: dto.projectId,
        userId: dto.userId,
        roleName: dto.roleName ?? null,
        allocationPct: dto.allocationPct ?? 100,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        remark: dto.remark ?? null,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "resource.create",
      targetType: "resource",
      targetId: res.id,
      detail: { userId: dto.userId, allocationPct: dto.allocationPct ?? 100 },
    });
    return res;
  }

  async update(id: number, dto: UpdateResourceDto) {
    await this.findOneOrThrow(id);
    const data: Record<string, unknown> = { ...dto };
    if (dto.startDate !== undefined) data.startDate = dto.startDate ? new Date(dto.startDate) : null;
    if (dto.endDate !== undefined) data.endDate = dto.endDate ? new Date(dto.endDate) : null;
    delete (data as { projectId?: number }).projectId;
    return this.prisma.projectResource.update({ where: { id }, data });
  }

  async remove(id: number) {
    const res = await this.findOneOrThrow<{ projectId: number }>(id);
    await this.prisma.projectResource.delete({ where: { id } });
    await this.activity.record({
      projectId: res.projectId,
      action: "resource.remove",
      targetType: "resource",
      targetId: id,
    });
    return { id };
  }

  /**
   * 人员负载分析：跨项目按人员汇总投入百分比。
   * 合计 > 100 视为过载（overloaded）。租户隔离由 Prisma 拦截器自动注入。
   */
  async personnelLoad() {
    const resources = await this.prisma.projectResource.findMany({
      select: { userId: true, projectId: true, allocationPct: true },
    });
    if (resources.length === 0) return { items: [] };

    const projectIds = Array.from(new Set(resources.map((r) => r.projectId)));
    const projects = await this.prisma.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, name: true },
    });
    const projectMap = new Map(projects.map((p) => [p.id, p.name]));

    const byUser = new Map<
      number,
      { userId: number; totalAllocation: number; projectCount: number; projects: string[] }
    >();
    for (const r of resources) {
      const entry = byUser.get(r.userId) ?? {
        userId: r.userId,
        totalAllocation: 0,
        projectCount: 0,
        projects: [],
      };
      entry.totalAllocation += r.allocationPct;
      entry.projectCount += 1;
      const pName = projectMap.get(r.projectId);
      if (pName && !entry.projects.includes(pName)) entry.projects.push(pName);
      byUser.set(r.userId, entry);
    }

    const userIds = Array.from(byUser.keys());
    const users = await this.prisma.sysUser.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true, nickname: true },
    });
    const nameMap = new Map(users.map((u) => [u.id, u.nickname || u.username]));

    const items = Array.from(byUser.values())
      .map((e) => ({
        ...e,
        userName: nameMap.get(e.userId) ?? null,
        overloaded: e.totalAllocation > 100,
      }))
      .sort((a, b) => b.totalAllocation - a.totalAllocation);
    return { items };
  }
}
