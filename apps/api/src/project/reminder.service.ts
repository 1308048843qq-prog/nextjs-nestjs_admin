import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { RequestContext } from "../common/context/request-context";
import { NoticeService } from "../sys/notice/notice.service";
import { ProjectActivityService } from "./activity.service";

// 系统级操作人（用于后台定时提醒写入的审计/创建人字段，非 0 以触发租户注入）
const SYSTEM_USER_ID = 1;
// 即将到期窗口：未来 24 小时内
const DUE_SOON_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * 任务到期 / 延期提醒服务。
 * 由 BullMQ 可重复任务驱动（见 reminder.consumer + project.module），
 * 严禁使用单机 setInterval。扫描跨租户的未完成且临近/超过截止日期的任务，
 * 按租户分组后在对应租户上下文内给负责人下发站内通知。
 */
@Injectable()
export class ProjectReminderService {
  private readonly logger = new Logger("ProjectReminderService");

  constructor(
    private readonly prisma: PrismaService,
    private readonly notice: NoticeService,
    private readonly activity: ProjectActivityService,
  ) {}

  // 扫描并下发提醒，返回统计；可被定时消费者或手动触发调用
  async scanAndNotify() {
    const now = new Date();
    const soon = new Date(now.getTime() + DUE_SOON_WINDOW_MS);

    // 1. 跨租户读取：以超管上下文绕过租户隔离，仅取未完成、有负责人、有截止时间且临近/超期的任务
    const tasks = await RequestContext.run(
      { userId: 0, deptId: 0, tenantId: 0, dataScope: 1, authorizedDeptIds: [], isSuperAdmin: true },
      () =>
        this.prisma.projectTask.findMany({
          where: {
            status: { in: [0, 1] },
            assigneeId: { not: null },
            dueDate: { not: null, lte: soon },
          },
          select: { id: true, title: true, projectId: true, assigneeId: true, dueDate: true, tenantId: true },
        }),
    );

    if (tasks.length === 0) {
      this.logger.log("No due/overdue tasks to remind.");
      return { scanned: 0, notified: 0 };
    }

    // 2. 按租户分组
    const byTenant = new Map<number, typeof tasks>();
    for (const t of tasks) {
      const tid = t.tenantId ?? 0;
      const list = byTenant.get(tid) ?? [];
      list.push(t);
      byTenant.set(tid, list);
    }

    let notified = 0;
    // 3. 逐租户在其上下文内下发通知（确保 SysNotice/SysUserNotice 写入正确租户）
    for (const [tenantId, list] of byTenant) {
      await RequestContext.run(
        { userId: SYSTEM_USER_ID, deptId: 0, tenantId, dataScope: 1, authorizedDeptIds: [], isSuperAdmin: false },
        async () => {
          for (const task of list) {
            const overdue = task.dueDate ? task.dueDate.getTime() < now.getTime() : false;
            const title = overdue ? "任务已延期提醒" : "任务即将到期提醒";
            const content = overdue
              ? `任务「${task.title}」已超过截止时间，请尽快处理`
              : `任务「${task.title}」将在 24 小时内到期，请及时跟进`;
            await this.notice.create(
              {
                title,
                content,
                noticeType: 1,
                targetType: 1,
                targetIds: [task.assigneeId],
                status: 1,
                channels: ["station"],
              },
              SYSTEM_USER_ID,
            );
            await this.activity.record({
              projectId: task.projectId,
              action: overdue ? "reminder.overdue" : "reminder.due",
              targetType: "task",
              targetId: task.id,
              detail: { title: task.title },
            });
            notified++;
          }
        },
      );
    }

    this.logger.log(`Reminder scan done. scanned=${tasks.length}, notified=${notified}`);
    return { scanned: tasks.length, notified };
  }
}
