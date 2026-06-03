import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { CreateProjectMemberDto, UpdateProjectMemberDto } from "./dto/member.dto";

@Injectable()
export class ProjectMemberService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectMember;
  }

  protected readonly notFoundMessage = "项目成员不存在";

  // 查询某项目全部成员，并补充用户昵称/账号/部门信息
  async listByProject(projectId: number) {
    const members = await this.prisma.projectMember.findMany({
      where: { projectId },
      orderBy: [{ roleType: "asc" }, { id: "asc" }],
    });
    if (members.length === 0) return members;

    const userIds = Array.from(new Set(members.map((m) => m.userId)));
    const users = await this.prisma.sysUser.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true, nickname: true, deptId: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    return members.map((m) => {
      const u = userMap.get(m.userId);
      return {
        ...m,
        userName: u?.username ?? null,
        nickName: u?.nickname ?? null,
      };
    });
  }

  // 添加项目成员（同项目同用户唯一）
  async create(dto: CreateProjectMemberDto) {
    await this.ensureProject(dto.projectId);

    const exist = await this.prisma.projectMember.findFirst({
      where: { projectId: dto.projectId, userId: dto.userId },
    });
    if (exist) throw new BadRequestException("该用户已是项目成员");

    const member = await this.prisma.projectMember.create({
      data: {
        projectId: dto.projectId,
        userId: dto.userId,
        roleType: dto.roleType ?? 2,
        costRate: dto.costRate ?? 0,
      },
    });

    await this.activity.record({
      projectId: dto.projectId,
      action: "member.add",
      targetType: "member",
      targetId: member.id,
      detail: { userId: dto.userId },
    });

    return member;
  }

  // 修改成员项目角色
  async update(id: number, dto: UpdateProjectMemberDto) {
    const member = await this.findOneOrThrow<{ projectId: number }>(id);
    const data: Record<string, unknown> = {};
    if (dto.roleType !== undefined) data.roleType = dto.roleType;
    if (dto.costRate !== undefined) data.costRate = dto.costRate;
    const updated = await this.prisma.projectMember.update({
      where: { id },
      data,
    });
    await this.activity.record({
      projectId: member.projectId,
      action: "member.update",
      targetType: "member",
      targetId: id,
    });
    return updated;
  }

  // 移除项目成员（物理删除关联，成员关系非业务留痕主体）
  async remove(id: number) {
    const member = await this.findOneOrThrow<{ projectId: number; userId: number; roleType: number }>(id);
    if (member.roleType === 1) {
      throw new BadRequestException("项目负责人不可直接移除，请先变更负责人");
    }
    await this.prisma.projectMember.delete({ where: { id } });
    await this.activity.record({
      projectId: member.projectId,
      action: "member.remove",
      targetType: "member",
      targetId: id,
      detail: { userId: member.userId },
    });
    return { id };
  }

  // 设置项目负责人：原负责人降为成员、目标用户升为负责人并同步 Project.ownerId
  async setOwner(projectId: number, userId: number) {
    await this.ensureProject(projectId);

    await this.prisma.$transaction(async (tx) => {
      // 原负责人降级为普通成员
      await tx.projectMember.updateMany({
        where: { projectId, roleType: 1 },
        data: { roleType: 2 },
      });

      const exist = await tx.projectMember.findFirst({
        where: { projectId, userId },
      });
      if (exist) {
        await tx.projectMember.update({
          where: { id: exist.id },
          data: { roleType: 1 },
        });
      } else {
        await tx.projectMember.create({
          data: { projectId, userId, roleType: 1 },
        });
      }

      await tx.project.update({ where: { id: projectId }, data: { ownerId: userId } });
    });

    await this.activity.record({
      projectId,
      action: "member.setOwner",
      targetType: "project",
      targetId: projectId,
      detail: { userId },
    });

    return { projectId, ownerId: userId };
  }

  private async ensureProject(projectId: number) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new BadRequestException("项目不存在");
  }
}
