import { Injectable, BadRequestException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { RequestContext } from "../common/context/request-context";
import { NoticeService } from "../sys/notice/notice.service";
import { ProjectActivityService } from "./activity.service";
import { CreateCommentDto, UpdateCommentDto, QueryCommentDto } from "./dto/comment.dto";

@Injectable()
export class ProjectCommentService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
    private readonly notice: NoticeService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectTaskComment;
  }

  protected readonly notFoundMessage = "评论不存在";

  // 按任务分页查询评论（时间正序，附评论人姓名）
  async listByTask(query: QueryCommentDto) {
    const take = query.pageSize && query.pageSize > 0 ? query.pageSize : 20;
    const skip = (Math.max(query.page ?? 1, 1) - 1) * take;
    const [items, total] = await Promise.all([
      this.prisma.projectTaskComment.findMany({
        where: { taskId: query.taskId },
        orderBy: { createdAt: "asc" },
        skip,
        take,
      }),
      this.prisma.projectTaskComment.count({ where: { taskId: query.taskId } }),
    ]);
    const enriched = await this.enrichAuthors(items);
    return {
      items: enriched,
      total,
      page: Math.max(query.page ?? 1, 1),
      pageSize: take,
      totalPages: Math.ceil(total / take),
    };
  }

  async create(dto: CreateCommentDto) {
    const task = await this.prisma.projectTask.findUnique({ where: { id: dto.taskId } });
    if (!task) throw new BadRequestException("任务不存在");

    const comment = await this.prisma.projectTaskComment.create({
      data: { projectId: task.projectId, taskId: dto.taskId, content: dto.content },
    });

    await this.activity.record({
      projectId: task.projectId,
      action: "comment.create",
      targetType: "task",
      targetId: dto.taskId,
      detail: { title: task.title },
    });

    // 通知任务负责人（评论人本人除外）
    const ctx = RequestContext.get();
    if (task.assigneeId && task.assigneeId !== ctx?.userId) {
      await this.notice.create(
        {
          title: "任务新评论提醒",
          content: `任务「${task.title}」有新评论`,
          noticeType: 1,
          targetType: 1,
          targetIds: [task.assigneeId],
          status: 1,
          channels: ["station"],
        },
        ctx?.userId ?? 0,
      );
    }

    return comment;
  }

  async update(id: number, dto: UpdateCommentDto) {
    const comment = await this.findOneOrThrow<{ createBy: number | null }>(id);
    this.ensureOwner(comment.createBy);
    return this.prisma.projectTaskComment.update({
      where: { id },
      data: { content: dto.content },
    });
  }

  async remove(id: number) {
    const comment = await this.findOneOrThrow<{ createBy: number | null }>(id);
    this.ensureOwner(comment.createBy);
    await this.prisma.projectTaskComment.delete({ where: { id } });
    return { id };
  }

  // 仅允许评论作者本人或超级管理员删除/编辑
  private ensureOwner(createBy: number | null) {
    const ctx = RequestContext.get();
    if (ctx?.isSuperAdmin) return;
    if (createBy && ctx?.userId && createBy === ctx.userId) return;
    throw new ForbiddenException("只能操作本人的评论");
  }

  private async enrichAuthors(items: Array<Record<string, unknown>>) {
    if (items.length === 0) return items;
    const userIds = Array.from(
      new Set(items.map((c) => c.createBy as number).filter((v): v is number => !!v)),
    );
    const users = userIds.length
      ? await this.prisma.sysUser.findMany({
          where: { id: { in: userIds } },
          select: { id: true, username: true, nickname: true, avatar: true },
        })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));
    return items.map((c) => {
      const u = userMap.get(c.createBy as number);
      return {
        ...c,
        authorName: u ? u.nickname || u.username : null,
        authorAvatar: u?.avatar ?? null,
      };
    });
  }
}
