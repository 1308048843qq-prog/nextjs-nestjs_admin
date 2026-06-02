import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { RequestContext } from "../common/context/request-context";

/** 项目动态 / 操作日志写入参数 */
export interface RecordActivityInput {
  projectId: number;
  action: string;
  targetType?: string;
  targetId?: number;
  detail?: Record<string, unknown>;
}

/**
 * 项目动态服务：统一记录项目内的关键操作（创建项目、改任务状态、更新进度等），
 * 供详情页「项目动态」时间线展示，同时充当项目级操作日志。
 */
@Injectable()
export class ProjectActivityService {
  constructor(private readonly prisma: PrismaService) {}

  // 记录一条项目动态；operatorId 取自请求上下文当前用户
  async record(input: RecordActivityInput) {
    const ctx = RequestContext.get();
    return this.prisma.projectActivity.create({
      data: {
        projectId: input.projectId,
        action: input.action,
        targetType: input.targetType ?? null,
        targetId: input.targetId ?? null,
        detail: input.detail ? JSON.stringify(input.detail) : null,
        operatorId: ctx?.userId ?? null,
      },
    });
  }

  // 分页查询某项目的动态时间线（按时间倒序）
  async listByProject(projectId: number, page = 1, pageSize = 20) {
    const take = pageSize > 0 ? pageSize : 20;
    const skip = (Math.max(page, 1) - 1) * take;
    const [items, total] = await Promise.all([
      this.prisma.projectActivity.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      this.prisma.projectActivity.count({ where: { projectId } }),
    ]);
    return {
      items,
      total,
      page: Math.max(page, 1),
      pageSize: take,
      totalPages: Math.ceil(total / take),
    };
  }
}
