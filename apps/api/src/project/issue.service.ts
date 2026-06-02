import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { RequestContext } from "../common/context/request-context";
import { NoticeService } from "../sys/notice/notice.service";
import { ProjectActivityService } from "./activity.service";
import { enrichUserNames } from "./risk.service";
import { CreateIssueDto, UpdateIssueDto, QueryIssueDto } from "./dto/issue.dto";

@Injectable()
export class ProjectIssueService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
    private readonly notice: NoticeService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectIssue;
  }

  protected readonly notFoundMessage = "问题不存在";

  async list(query: QueryIssueDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.status !== undefined) where.status = query.status;
    if (query.title) where.title = { contains: query.title };
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });
    result.items = await enrichUserNames(this.prisma, result.items, ["assigneeId"]);
    return result;
  }

  async create(dto: CreateIssueDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");
    const issue = await this.prisma.projectIssue.create({
      data: {
        projectId: dto.projectId,
        taskId: dto.taskId ?? null,
        title: dto.title,
        description: dto.description ?? null,
        priority: dto.priority ?? 2,
        status: dto.status ?? 0,
        assigneeId: dto.assigneeId ?? null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        resolution: dto.resolution ?? null,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "issue.create",
      targetType: "issue",
      targetId: issue.id,
      detail: { title: dto.title },
    });
    await this.notifyAssignee(issue.assigneeId, dto.title);
    return issue;
  }

  async update(id: number, dto: UpdateIssueDto) {
    const existing = await this.findOneOrThrow<{ status: number }>(id);
    const data: Record<string, unknown> = { ...dto };
    if (dto.dueDate !== undefined) data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    delete (data as { projectId?: number }).projectId;
    // 进入已解决状态时记录解决时间
    if (dto.status === 2 && existing.status !== 2) data.resolvedAt = new Date();
    return this.prisma.projectIssue.update({ where: { id }, data });
  }

  async remove(id: number) {
    const issue = await this.findOneOrThrow<{ projectId: number }>(id);
    await this.prisma.projectIssue.delete({ where: { id } });
    await this.activity.record({
      projectId: issue.projectId,
      action: "issue.remove",
      targetType: "issue",
      targetId: id,
    });
    return { id };
  }

  private async notifyAssignee(assigneeId: number | null, title: string) {
    const ctx = RequestContext.get();
    if (assigneeId && assigneeId !== ctx?.userId) {
      await this.notice.create(
        {
          title: "问题指派提醒",
          content: `你被指派处理问题「${title}」`,
          noticeType: 1,
          targetType: 1,
          targetIds: [assigneeId],
          status: 1,
          channels: ["station"],
        },
        ctx?.userId ?? 0,
      );
    }
  }
}
