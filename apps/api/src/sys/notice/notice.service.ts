import { Injectable, BadRequestException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { SmsService } from "../sms/sms.service";
import { BaseCrudService } from "../../common/services/base-crud.service";

@Injectable()
export class NoticeService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly smsService: SmsService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.sysNotice;
  }

  protected readonly notFoundMessage = "通知公告不存在";

  async create(dto: any, userId: number) {
    const data = {
      title: dto.title,
      content: dto.content,
      noticeType: dto.noticeType || 1,
      channels: dto.channels ? JSON.stringify(dto.channels) : undefined,
      targetType: dto.targetType || 3,
      targetIds: dto.targetIds ? JSON.stringify(dto.targetIds) : undefined,
      status: dto.status || 0,
      createBy: userId,
    };

    const record = await this.prisma.sysNotice.create({
      data,
    });

    if (record.status === 1) {
      await this.distribute(record.id, record.targetType, record.targetIds);
    }

    return record;
  }

  async findAll(query: { page?: number; pageSize?: number; title?: string; noticeType?: number; status?: number }) {
    const where: any = { deleted: 0 };
    if (query?.title) {
      where.title = { contains: query.title };
    }
    if (query?.noticeType !== undefined) {
      where.noticeType = query.noticeType;
    }
    if (query?.status !== undefined) {
      where.status = query.status;
    }

    return this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: { createdAt: "desc" },
    });
  }

  async findOne(id: number) {
    const record = await this.prisma.sysNotice.findFirst({
      where: { id, deleted: 0 },
    });
    if (!record) {
      throw new NotFoundException("通知公告不存在");
    }
    return record;
  }

  async update(id: number, dto: any, _userId: number) {
    const old = await this.findOne(id);
    // SysNotice 无 updateBy 列：不写入审计更新人，避免 "Unknown argument updateBy"
    const data: any = {
      title: dto.title,
      content: dto.content,
      noticeType: dto.noticeType,
      channels: dto.channels ? JSON.stringify(dto.channels) : undefined,
      targetType: dto.targetType,
      targetIds: dto.targetIds ? JSON.stringify(dto.targetIds) : undefined,
      status: dto.status,
    };

    const record = await this.prisma.sysNotice.update({
      where: { id },
      data,
    });

    if (old.status !== 1 && record.status === 1) {
      await this.distribute(record.id, record.targetType, record.targetIds);
    }

    return record;
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.sysNotice.update({
      where: { id },
      data: { deleted: 1 },
    });
  }

  async publish(id: number, _userId: number) {
    const record = await this.findOne(id);
    if (record.status === 1) {
      return record;
    }

    // SysNotice 无 updateBy 列
    const updated = await this.prisma.sysNotice.update({
      where: { id },
      data: { status: 1 },
    });

    await this.distribute(updated.id, updated.targetType, updated.targetIds);
    return updated;
  }

  private async distribute(noticeId: number, targetType: number, targetIdsStr: string | null) {
    let targetUsers: any[] = [];

    // 清除可能存在的旧关联数据，防重复发布
    await this.prisma.sysUserNotice.deleteMany({
      where: { noticeId },
    });

    if (targetType === 1) {
      const ids = JSON.parse(targetIdsStr || "[]") as number[];
      if (ids.length > 0) {
        // 通过租户隔离的 SysUser 查询验证 id 合法性，阻止跨租户注入
        targetUsers = await this.prisma.sysUser.findMany({
          where: { id: { in: ids }, deleted: 0 },
          select: { id: true, email: true, phone: true },
          __skipDataScope: true,
        } as any);
      }
    } else if (targetType === 2) {
      const deptIds = JSON.parse(targetIdsStr || "[]") as number[];
      // 公告分发面向全部目标用户：__skipDataScope 越过操作者数据权限，但仍受租户隔离约束
      targetUsers = await this.prisma.sysUser.findMany({
        where: { deptId: { in: deptIds }, deleted: 0 },
        select: { id: true, email: true, phone: true },
        __skipDataScope: true,
      } as any);
    } else {
      targetUsers = await this.prisma.sysUser.findMany({
        where: { deleted: 0 },
        select: { id: true, email: true, phone: true },
        __skipDataScope: true,
      } as any);
    }

    const targetUserIds = new Set<number>(targetUsers.map((u) => u.id));

    // SysUserNotice 无 tenantId 列：隔离由 userId + notice 关联(租户化)保证
    const userNoticeData = Array.from(targetUserIds).map((uid) => ({
      userId: uid,
      noticeId,
      isRead: 0,
    }));

    if (userNoticeData.length > 0) {
      await this.prisma.sysUserNotice.createMany({
        data: userNoticeData,
      });
    }

    // 记录推送日志审计 (SysNoticeSendLog)
    let channels: string[] = ["station"];
    const notice = await this.prisma.sysNotice.findUnique({ where: { id: noticeId } });
    if (!notice) return;

    // 实时推送 WebSocket 通知 + 未读计数
    try {
      const { ChatGateway } = require("../chat/chat.gateway");
      for (const uid of targetUserIds) {
        ChatGateway.sendToUser(uid, "notice", {
          noticeId,
          title: notice.title || "",
          content: notice.content || "",
          noticeType: notice.noticeType || 1,
          time: new Date().toISOString(),
        });
      }
      // 推送最新未读计数
      for (const uid of targetUserIds) {
        const unreadNotice = await this.prisma.sysUserNotice.count({
          where: { userId: uid, isRead: 0, notice: { deleted: 0, status: 1 } },
        });
        const unreadChat = await this.prisma.sysChatMessage.count({
          where: { receiverId: uid, isRead: 0 },
        });
        ChatGateway.sendToUser(uid, "unread", { noticeCount: unreadNotice, chatCount: unreadChat });
      }
    } catch { /* WebSocket 未就绪，静默降级 */ }

    try {
      if (notice.channels) {
        channels = JSON.parse(notice.channels);
      }
    } catch {}

    // 清理可能存在的旧发送日志，防重复
    await this.prisma.sysNoticeSendLog.deleteMany({ where: { noticeId } });

    for (const channel of channels) {
      let status = 1;
      let successCount = 0;
      let errorMsg: string | null = null;

      if (channel === "station") {
        successCount = targetUserIds.size;
      } else if (channel === "email") {
        const emailUsers = targetUsers.filter((u) => u.email);
        let successMail = 0;
        const errors: string[] = [];

        for (const user of emailUsers) {
          try {
            await this.emailService.sendNow({
              to: user.email,
              subject: notice.title,
              html: notice.content || "",
            });
            successMail++;
          } catch (err: any) {
            errors.push(`${user.email}: ${err.message || err}`);
          }
        }

        successCount = successMail;
        if (errors.length > 0 || successMail < emailUsers.length) {
          status = 2;
          errorMsg = errors.join("; ");
        }
      } else if (channel === "sms") {
        const smsUsers = targetUsers.filter((u) => u.phone);
        let successSms = 0;
        const errors: string[] = [];

        for (const user of smsUsers) {
          try {
            const res = await this.smsService.dispatch({
              phone: user.phone,
              templateKey: "notice",
              params: { title: notice.title, content: notice.content || "" },
              smsType: "notice",
              bizType: "notice",
            });
            if (res.success) {
              successSms++;
            } else {
              errors.push(`${user.phone}: ${res.message}`);
            }
          } catch (err: any) {
            errors.push(`${user.phone}: ${err.message || err}`);
          }
        }

        successCount = successSms;
        if (errors.length > 0 || successSms < smsUsers.length) {
          status = 2;
          errorMsg = errors.join("; ");
        }
      }

      await this.prisma.sysNoticeSendLog.create({
        data: {
          noticeId,
          channel,
          status,
          targetCount: targetUserIds.size,
          successCount,
          errorMsg: errorMsg || undefined,
        },
      });
    }
  }

  // ============================================================================
  // 用户接收端接口
  // ============================================================================

  async getMyNotices(userId: number, query: { page: number; pageSize: number; isRead?: number }) {
    // 在查询层(而非分页后内存中)过滤已删除/未发布的通知，保证分页与 total 准确
    const where: any = { userId, notice: { deleted: 0, status: 1 } };
    if (query.isRead !== undefined) {
      where.isRead = query.isRead;
    }

    const [list, total] = await Promise.all([
      this.prisma.sysUserNotice.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { id: "desc" },
        include: {
          notice: true,
        },
      }),
      this.prisma.sysUserNotice.count({ where }),
    ]);

    const items = list.map((un) => ({
      id: un.id,
      noticeId: un.noticeId,
      title: un.notice.title,
      content: un.notice.content,
      noticeType: un.notice.noticeType,
      createdAt: un.notice.createdAt,
      isRead: un.isRead,
      readTime: un.readTime,
    }));

    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  }

  async read(id: number, userId: number) {
    const un = await this.prisma.sysUserNotice.findFirst({
      where: { id, userId },
    });
    if (!un) {
      throw new NotFoundException("未找到对应的信件记录");
    }
    return this.prisma.sysUserNotice.update({
      where: { id },
      data: { isRead: 1, readTime: new Date() },
    });
  }

  async readAll(userId: number) {
    return this.prisma.sysUserNotice.updateMany({
      where: { userId, isRead: 0 },
      data: { isRead: 1, readTime: new Date() },
    });
  }

  async getUnreadCount(userId: number) {
    const count = await this.prisma.sysUserNotice.count({
      where: {
        userId,
        isRead: 0,
        notice: {
          deleted: 0,
          status: 1,
        },
      },
    });
    return { count };
  }

  // 获取公告推送的发送日志列表
  async getSendLogs(noticeId: number, page = 1, pageSize = 10) {
    const notice = await this.prisma.sysNotice.findFirst({
      where: { id: noticeId, deleted: 0 },
    });
    if (!notice) {
      throw new NotFoundException("通知公告不存在");
    }

    const where = { noticeId };
    const [list, total] = await Promise.all([
      this.prisma.sysNoticeSendLog.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { sendTime: "desc" },
      }),
      this.prisma.sysNoticeSendLog.count({ where }),
    ]);
    return {
      items: list,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  // 重试发送通知（重新进行推送分发）
  async retryPublish(noticeId: number, _userId: number) {
    const notice = await this.prisma.sysNotice.findUnique({ where: { id: noticeId } });
    if (!notice) throw new NotFoundException("未找到该公告");
    if (notice.status !== 1) throw new BadRequestException("只有已发布公告才可重试发送");

    await this.distribute(notice.id, notice.targetType, notice.targetIds);
    return { success: true };
  }
}
