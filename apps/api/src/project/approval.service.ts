import { Injectable, BadRequestException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { RequestContext } from "../common/context/request-context";
import { NoticeService } from "../sys/notice/notice.service";
import { ProjectActivityService } from "./activity.service";
import { enrichUserNames } from "./risk.service";
import { DecideApprovalDto, QueryApprovalDto } from "./dto/approval.dto";

export interface CreateApprovalInput {
  projectId: number;
  bizType: string;
  bizId?: number;
  title: string;
  approverId: number;
}

@Injectable()
export class ProjectApprovalService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
    private readonly notice: NoticeService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectApproval;
  }

  protected readonly notFoundMessage = "审批单不存在";

  async list(query: QueryApprovalDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.bizType) where.bizType = query.bizType;
    if (query.status !== undefined) where.status = query.status;
    // scope=mine：仅当前用户作为审批人的待办
    if (query.scope === "mine") {
      const ctx = RequestContext.get();
      where.approverId = ctx?.userId ?? -1;
      if (query.status === undefined) where.status = 0;
    }
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ createdAt: "desc" }],
    });
    result.items = await enrichUserNames(this.prisma, result.items, ["applicantId", "approverId"]);
    return result;
  }

  /** 由变更 / 验收等业务发起审批单 */
  async createForBiz(input: CreateApprovalInput) {
    const ctx = RequestContext.get();
    const approval = await this.prisma.projectApproval.create({
      data: {
        projectId: input.projectId,
        bizType: input.bizType,
        bizId: input.bizId ?? null,
        title: input.title,
        applicantId: ctx?.userId ?? null,
        approverId: input.approverId,
        status: 0,
      },
    });
    await this.notice.create(
      {
        title: "待审批提醒",
        content: `有一条「${input.title}」待你审批`,
        noticeType: 1,
        targetType: 1,
        targetIds: [input.approverId],
        status: 1,
        channels: ["station"],
      },
      ctx?.userId ?? 0,
    );
    return approval;
  }

  /** 审批人做出通过 / 驳回决策；返回更新后的审批单 */
  async decide(id: number, dto: DecideApprovalDto) {
    const approval = await this.findOneOrThrow<{
      id: number;
      projectId: number;
      approverId: number | null;
      status: number;
      bizType: string;
      bizId: number | null;
      applicantId: number | null;
      title: string;
    }>(id);
    if (approval.status !== 0) throw new BadRequestException("该审批单已处理");
    const ctx = RequestContext.get();
    if (!ctx?.isSuperAdmin && approval.approverId && approval.approverId !== ctx?.userId) {
      throw new ForbiddenException("只能处理指派给你的审批");
    }
    const updated = await this.prisma.projectApproval.update({
      where: { id },
      data: { status: dto.status, comment: dto.comment ?? null, approvedAt: new Date() },
    });
    await this.activity.record({
      projectId: approval.projectId,
      action: dto.status === 1 ? "approval.approve" : "approval.reject",
      targetType: "approval",
      targetId: id,
      detail: { title: approval.title, bizType: approval.bizType },
    });
    // 回写关联业务状态（变更）
    if (approval.bizType === "change" && approval.bizId) {
      await this.prisma.projectChange.update({
        where: { id: approval.bizId },
        data: { status: dto.status === 1 ? 1 : 2 },
      });
    }
    // 通知申请人结果
    if (approval.applicantId) {
      await this.notice.create(
        {
          title: "审批结果通知",
          content: `「${approval.title}」已${dto.status === 1 ? "通过" : "驳回"}`,
          noticeType: 1,
          targetType: 1,
          targetIds: [approval.applicantId],
          status: 1,
          channels: ["station"],
        },
        ctx?.userId ?? 0,
      );
    }
    return updated;
  }
}
