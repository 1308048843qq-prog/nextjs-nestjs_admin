import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";

@Injectable()
export class RoleService {
  constructor(private prisma: PrismaService) {}

  // 分页查询角色列表，支持按名称、编码模糊搜索和状态精确过滤
  async findAll(
    page = 1,
    pageSize = 10,
    filters?: { name?: string; code?: string; status?: number },
  ) {
    const where: any = {};
    if (filters?.name) {
      where.name = { contains: filters.name };
    }
    if (filters?.code) {
      where.code = { contains: filters.code };
    }
    if (filters?.status !== undefined && filters?.status !== null) {
      where.status = filters.status;
    }

    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.sysRole.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { id: "asc" },
      }),
      this.prisma.sysRole.count({ where }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  // 简单列表，不分页，用于下拉选择
  async findAllSimple() {
    return this.prisma.sysRole.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { id: "asc" },
    });
  }

  // 切换角色状态
  async changeStatus(id: number, status: number) {
    await this.findOne(id);
    return this.prisma.sysRole.update({
      where: { id },
      data: { status },
    });
  }

  async findOne(id: number) {
    const role = await this.prisma.sysRole.findUnique({
      where: { id },
      include: {
        roleMenus: { select: { menuId: true } },
        roleDepts: { select: { deptId: true } },
      },
    });
    if (!role) throw new NotFoundException("Role not found");
    return {
      ...role,
      menuIds: role.roleMenus.map((rm) => rm.menuId),
      deptIds: role.roleDepts.map((rd) => rd.deptId),
    };
  }

  async create(dto: CreateRoleDto) {
    const existing = await this.prisma.sysRole.findUnique({
      where: { code: dto.code },
    });
    if (existing) throw new BadRequestException("Role code already exists");
    return this.prisma.sysRole.create({ data: dto });
  }

  async update(id: number, dto: UpdateRoleDto) {
    await this.findOne(id);
    return this.prisma.sysRole.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    // Check if role has users
    const userCount = await this.prisma.sysUserRole.count({
      where: { roleId: id },
    });
    if (userCount > 0) {
      throw new BadRequestException("Cannot delete role with assigned users");
    }

    // Remove role-menu associations
    await this.prisma.sysRoleMenu.deleteMany({ where: { roleId: id } });

    return this.prisma.sysRole.delete({ where: { id } });
  }

  async assignMenus(roleId: number, menuIds: number[]) {
    await this.findOne(roleId);

    // Replace all role-menu associations
    await this.prisma.sysRoleMenu.deleteMany({ where: { roleId } });

    if (menuIds.length > 0) {
      await this.prisma.sysRoleMenu.createMany({
        data: menuIds.map((menuId) => ({ roleId, menuId })),
      });
    }

    return { success: true };
  }

  // 分配数据权限部门（dataScope=2 自定义时使用）
  async assignDepts(roleId: number, deptIds: number[]) {
    await this.findOne(roleId);

    await this.prisma.sysRoleDept.deleteMany({ where: { roleId } });

    if (deptIds.length > 0) {
      await this.prisma.sysRoleDept.createMany({
        data: deptIds.map((deptId) => ({ roleId, deptId })),
      });
    }

    return { success: true };
  }
}
