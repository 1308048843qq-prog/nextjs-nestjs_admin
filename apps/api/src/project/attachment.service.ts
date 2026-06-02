import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { CreateAttachmentDto, QueryAttachmentDto } from "./dto/attachment.dto";

@Injectable()
export class ProjectAttachmentService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectAttachment;
  }

  protected readonly notFoundMessage = "附件不存在";

  // 按项目或任务查询附件（时间倒序）
  async list(query: QueryAttachmentDto) {
    if (!query.projectId && !query.taskId) {
      throw new BadRequestException("projectId 与 taskId 至少传一个");
    }
    const where: { projectId?: number; taskId?: number } = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.taskId) where.taskId = query.taskId;
    const items = await this.prisma.projectAttachment.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return this.enrichUploaders(items);
  }

  // 将一个已上传的 SysFile 关联为项目/任务附件，denormalize 文件元信息便于展示
  async create(dto: CreateAttachmentDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");

    if (dto.taskId) {
      const task = await this.prisma.projectTask.findUnique({ where: { id: dto.taskId } });
      if (!task || task.projectId !== dto.projectId) {
        throw new BadRequestException("任务不存在或不属于该项目");
      }
    }

    const file = await this.prisma.sysFile.findUnique({ where: { id: dto.fileId } });
    if (!file) throw new BadRequestException("文件不存在");

    const attachment = await this.prisma.projectAttachment.create({
      data: {
        projectId: dto.projectId,
        taskId: dto.taskId ?? null,
        fileId: file.id,
        fileName: file.originalName || file.fileName,
        url: file.url ?? null,
        fileSize: file.fileSize,
        fileSuffix: file.fileSuffix ?? null,
      },
    });

    await this.activity.record({
      projectId: dto.projectId,
      action: "attachment.upload",
      targetType: dto.taskId ? "task" : "project",
      targetId: dto.taskId ?? dto.projectId,
      detail: { fileName: attachment.fileName },
    });

    return this.serialize(attachment);
  }

  async remove(id: number) {
    const attachment = await this.findOneOrThrow<{ projectId: number; fileName: string }>(id);
    await this.prisma.projectAttachment.delete({ where: { id } });
    await this.activity.record({
      projectId: attachment.projectId,
      action: "attachment.remove",
      targetType: "attachment",
      targetId: id,
      detail: { fileName: attachment.fileName },
    });
    return { id };
  }

  private serialize(item: Record<string, unknown>): Record<string, unknown> {
    return { ...item, fileSize: (item.fileSize as bigint)?.toString() ?? "0" };
  }

  private async enrichUploaders(items: Array<Record<string, unknown>>) {
    const serialized = items.map((i) => this.serialize(i));
    if (serialized.length === 0) return serialized;
    const userIds = Array.from(
      new Set(serialized.map((a) => a.createBy as number).filter((v): v is number => !!v)),
    );
    const users = userIds.length
      ? await this.prisma.sysUser.findMany({
          where: { id: { in: userIds } },
          select: { id: true, username: true, nickname: true },
        })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));
    return serialized.map((a) => {
      const u = userMap.get(a.createBy as number);
      return { ...a, uploaderName: u ? u.nickname || u.username : null };
    });
  }
}
