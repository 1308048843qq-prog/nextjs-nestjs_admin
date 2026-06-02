import { Injectable, ConflictException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";
import { RequestContext } from "../../common/context/request-context";
import { BaseCrudService } from "../../common/services/base-crud.service";
import { PasswordHelperService } from "../../auth/password-helper.service";

@Injectable()
export class TenantService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHelper: PasswordHelperService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.sysTenant;
  }

  protected readonly notFoundMessage = "租户未找到";

  async create(dto: CreateTenantDto) {
    // 仅超级管理员可创建租户：非超管调用时拦截器会覆盖 bootstrap 写入的 tenantId，导致跨租户数据损坏
    const ctx = RequestContext.get();
    if (ctx && !ctx.isSuperAdmin) {
      throw new ForbiddenException("仅超级管理员可创建租户");
    }

    const existing = await this.prisma.sysTenant.findUnique({
      where: { tenantCode: dto.tenantCode },
    });
    if (existing) {
      throw new ConflictException("租户编码已存在");
    }

    // 在单个事务内创建租户并完成初始化(默认部门 + 租户管理员角色 + 管理员账号 + 菜单授权)，
    // 任何一步失败则整体回滚，避免产生无法登录的“空租户”。
    return this.prisma.$transaction(async (tx: any) => {
      const tenant = await tx.sysTenant.create({ data: dto });
      const bootstrap = await this.bootstrapTenant(tx, tenant);
      return { ...tenant, bootstrap };
    });
  }

  /**
   * 新租户初始化。受全局唯一约束(SysUser.username / SysRole.code 均为全局唯一)限制，
   * 账号与角色编码需按租户命名空间化。创建者为超级管理员，拦截器不会自动注入 tenantId，
   * 因此对各租户化模型显式写入 tenantId。
   */
  private async bootstrapTenant(
    tx: any,
    tenant: { id: number; tenantCode: string; tenantName: string },
  ) {
    // 1. 默认部门
    const dept = await tx.sysDept.create({
      data: {
        parentId: null,
        deptName: tenant.tenantName,
        ancestors: "",
        sort: 0,
        status: 1,
        tenantId: tenant.id,
      },
    });

    // 2. 租户管理员角色（code 全局唯一 → 按租户 id 命名空间化；dataScope=1 = 本租户全部数据）
    const role = await tx.sysRole.create({
      data: {
        name: "租户管理员",
        code: `tenant_admin_${tenant.id}`,
        status: 1,
        dataScope: 1,
        remark: `租户[${tenant.tenantName}]管理员`,
        tenantId: tenant.id,
      },
    });

    // 3. 管理员账号（username 全局唯一 → 按租户编码命名空间化），默认密码 admin123
    const adminUsername = `admin_${tenant.tenantCode}`;
    const defaultPassword = "admin123";
    const hashed = await this.passwordHelper.processAndHash(defaultPassword);
    const adminUser = await tx.sysUser.create({
      data: {
        username: adminUsername,
        password: hashed,
        nickname: `${tenant.tenantName}管理员`,
        userType: "admin",
        status: 1,
        isQuit: 0,
        deptId: dept.id,
        tenantId: tenant.id,
      },
    });

    // 4. 关联用户-角色
    await tx.sysUserRole.create({
      data: { userId: adminUser.id, roleId: role.id },
    });

    // 5. 角色菜单授权：授予除「租户管理(平台级)」子树以外的全部启用菜单
    const tenantMenus = await tx.sysMenu.findMany({
      where: {
        OR: [{ permission: { startsWith: "sys:tenant:" } }, { name: "TenantManage" }],
      },
      select: { id: true },
    });
    const excluded = new Set<number>(tenantMenus.map((m: any) => m.id));

    const menus = await tx.sysMenu.findMany({
      where: { status: 1 },
      select: { id: true },
    });
    const grantMenuIds = menus
      .map((m: any) => m.id)
      .filter((id: number) => !excluded.has(id));

    if (grantMenuIds.length > 0) {
      await tx.sysRoleMenu.createMany({
        data: grantMenuIds.map((menuId: number) => ({ roleId: role.id, menuId })),
      });
    }

    return { adminUsername, defaultPassword };
  }

  async findAll(query: { page?: number; pageSize?: number; tenantName?: string; status?: number }) {
    const where: any = {};
    if (query?.tenantName) {
      where.tenantName = { contains: query.tenantName };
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
    return this.findOneOrThrow(id);
  }

  async update(id: number, dto: UpdateTenantDto) {
    await this.findOne(id);
    if (dto.tenantCode) {
      const existing = await this.prisma.sysTenant.findFirst({
        where: { tenantCode: dto.tenantCode, NOT: { id } },
      });
      if (existing) {
        throw new ConflictException("租户编码已存在");
      }
    }
    return this.prisma.sysTenant.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    // 检查此租户下是否有关联用户，如果有则禁止删除
    const userCount = await this.prisma.sysUser.count({
      where: { tenantId: id },
    });
    if (userCount > 0) {
      throw new ConflictException("该租户下存在关联用户，无法删除");
    }

    return this.prisma.sysTenant.delete({
      where: { id },
    });
  }
}
