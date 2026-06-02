import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { enrichUserNames } from "./risk.service";
import {
  CreateAcceptanceDto,
  UpdateAcceptanceDto,
  DecideAcceptanceDto,
  QueryAcceptanceDto,
} from "./dto/acceptance.dto";

@Injectable()
export class ProjectAcceptanceService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectAcceptance;
  }

  protected readonly notFoundMessage = "验收单不存在";

  async list(query: QueryAcceptanceDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.conclusion !== undefined) where.conclusion = query.conclusion;
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ createdAt: "desc" }],
    });
    result.items = await enrichUserNames(this.prisma, result.items, ["acceptorId"]);
    return result;
  }

  async create(dto: CreateAcceptanceDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");
    const acceptance = await this.prisma.projectAcceptance.create({
      data: {
        projectId: dto.projectId,
        title: dto.title,
        content: dto.content ?? null,
        acceptorId: dto.acceptorId ?? null,
        conclusion: 0,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "acceptance.create",
      targetType: "acceptance",
      targetId: acceptance.id,
      detail: { title: dto.title },
    });
    return acceptance;
  }

  async update(id: number, dto: UpdateAcceptanceDto) {
    await this.findOneOrThrow(id);
    const data: Record<string, unknown> = { ...dto };
    delete (data as { projectId?: number }).projectId;
    return this.prisma.projectAcceptance.update({ where: { id }, data });
  }

  /** 提交验收结论（通过 / 不通过） */
  async decide(id: number, dto: DecideAcceptanceDto) {
    const acceptance = await this.findOneOrThrow<{ projectId: number; title: string }>(id);
    const updated = await this.prisma.projectAcceptance.update({
      where: { id },
      data: {
        conclusion: dto.conclusion,
        content: dto.content ?? undefined,
        acceptedAt: new Date(),
      },
    });
    await this.activity.record({
      projectId: acceptance.projectId,
      action: dto.conclusion === 1 ? "acceptance.pass" : "acceptance.fail",
      targetType: "acceptance",
      targetId: id,
      detail: { title: acceptance.title },
    });
    return updated;
  }

  async remove(id: number) {
    const acceptance = await this.findOneOrThrow<{ projectId: number }>(id);
    await this.prisma.projectAcceptance.delete({ where: { id } });
    await this.activity.record({
      projectId: acceptance.projectId,
      action: "acceptance.remove",
      targetType: "acceptance",
      targetId: id,
    });
    return { id };
  }
}
