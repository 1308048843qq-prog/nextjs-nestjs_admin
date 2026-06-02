import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { ProjectApprovalService } from "./approval.service";
import { enrichUserNames } from "./risk.service";
import {
  CreateChangeDto,
  UpdateChangeDto,
  QueryChangeDto,
  SubmitChangeDto,
} from "./dto/change.dto";

@Injectable()
export class ProjectChangeService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
    private readonly approval: ProjectApprovalService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectChange;
  }

  protected readonly notFoundMessage = "变更单不存在";

  async list(query: QueryChangeDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.status !== undefined) where.status = query.status;
    if (query.title) where.title = { contains: query.title };
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ createdAt: "desc" }],
    });
    result.items = await enrichUserNames(this.prisma, result.items, ["createBy"]);
    return result;
  }

  async create(dto: CreateChangeDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");
    const change = await this.prisma.projectChange.create({
      data: {
        projectId: dto.projectId,
        title: dto.title,
        changeType: dto.changeType ?? null,
        reason: dto.reason ?? null,
        content: dto.content ?? null,
        impact: dto.impact ?? null,
        status: 0,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "change.create",
      targetType: "change",
      targetId: change.id,
      detail: { title: dto.title },
    });
    // 若创建时已指定审批人，直接发起审批
    if (dto.approverId) {
      await this.submit(change.id, { approverId: dto.approverId });
    }
    return change;
  }

  async update(id: number, dto: UpdateChangeDto) {
    const existing = await this.findOneOrThrow<{ status: number }>(id);
    if (existing.status !== 0) throw new BadRequestException("已进入审批流的变更不可编辑");
    const data: Record<string, unknown> = { ...dto };
    delete (data as { projectId?: number }).projectId;
    delete (data as { approverId?: number }).approverId;
    return this.prisma.projectChange.update({ where: { id }, data });
  }

  /** 提交变更进入审批流，创建关联审批单 */
  async submit(id: number, dto: SubmitChangeDto) {
    const change = await this.findOneOrThrow<{
      id: number;
      projectId: number;
      title: string;
      approvalId: number | null;
      status: number;
    }>(id);
    if (change.approvalId) throw new BadRequestException("该变更已提交审批");
    const approval = await this.approval.createForBiz({
      projectId: change.projectId,
      bizType: "change",
      bizId: change.id,
      title: `变更审批：${change.title}`,
      approverId: dto.approverId,
    });
    await this.prisma.projectChange.update({
      where: { id },
      data: { approvalId: approval.id },
    });
    await this.activity.record({
      projectId: change.projectId,
      action: "change.submit",
      targetType: "change",
      targetId: id,
      detail: { title: change.title },
    });
    return { id, approvalId: approval.id };
  }

  async remove(id: number) {
    const change = await this.findOneOrThrow<{ projectId: number }>(id);
    await this.prisma.projectChange.delete({ where: { id } });
    await this.activity.record({
      projectId: change.projectId,
      action: "change.remove",
      targetType: "change",
      targetId: id,
    });
    return { id };
  }
}
