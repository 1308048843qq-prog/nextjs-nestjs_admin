import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateMenuDto } from "./dto/create-menu.dto";
import { UpdateMenuDto } from "./dto/update-menu.dto";

@Injectable()
export class MenuService {
  constructor(private prisma: PrismaService) {}

  // 构建过滤条件
  private buildWhere(filters?: { title?: string; status?: number }) {
    const where: any = {};
    if (filters?.title) {
      where.title = { contains: filters.title };
    }
    if (filters?.status !== undefined && filters?.status !== null) {
      where.status = filters.status;
    }
    return where;
  }

  // 查询菜单平铺列表，支持按标题模糊搜索和状态精确过滤
  async findAll(filters?: { title?: string; status?: number }) {
    const where = this.buildWhere(filters);
    return this.prisma.sysMenu.findMany({
      where,
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
  }

  // 查询菜单树形结构，支持同样的过滤参数
  async findTree(filters?: { title?: string; status?: number }) {
    const where = this.buildWhere(filters);
    const menus = await this.prisma.sysMenu.findMany({
      where,
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
    return this.buildTree(menus);
  }

  async findOne(id: number) {
    const menu = await this.prisma.sysMenu.findUnique({ where: { id } });
    if (!menu) throw new NotFoundException("Menu not found");
    return menu;
  }

  async create(dto: CreateMenuDto) {
    return this.prisma.sysMenu.create({ data: dto });
  }

  async update(id: number, dto: UpdateMenuDto) {
    await this.findOne(id);
    return this.prisma.sysMenu.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    // Check for children
    const children = await this.prisma.sysMenu.findMany({
      where: { parentId: id },
    });
    if (children.length > 0) {
      throw new BadRequestException(
        "Cannot delete menu with children. Delete children first.",
      );
    }

    // Remove role-menu associations
    await this.prisma.sysRoleMenu.deleteMany({ where: { menuId: id } });

    return this.prisma.sysMenu.delete({ where: { id } });
  }

  private buildTree(
    menus: Array<{
      id: number;
      parentId: number | null;
      [key: string]: any;
    }>,
    parentId: number | null = null,
  ): any[] {
    return menus
      .filter((m) => m.parentId === parentId)
      .map((m) => ({
        ...m,
        children: this.buildTree(menus, m.id),
      }));
  }

  async getUserMenuTree(roleIds: number[], isSuperAdmin: boolean): Promise<any[]> {
    const roleMenus = await this.prisma.sysRoleMenu.findMany({
      where: { roleId: { in: roleIds }, menu: { status: 1 } },
      include: { menu: true },
    });

    let menus;
    if (isSuperAdmin) {
      menus = await this.prisma.sysMenu.findMany({
        where: { status: 1, type: { in: [1, 2] } },
        orderBy: [{ sort: "asc" }, { id: "asc" }],
      });
    } else {
      const menuIds = [
        ...new Set(
          roleMenus
            .filter((rm) => [1, 2].includes(rm.menu.type))
            .map((rm) => rm.menuId),
        ),
      ];

      const directMenus = await this.prisma.sysMenu.findMany({
        where: { id: { in: menuIds }, status: 1 },
      });

      const allMenuIds = new Set(menuIds);
      for (const menu of directMenus) {
        let parentId = menu.parentId;
        while (parentId) {
          allMenuIds.add(parentId);
          const parent = await this.prisma.sysMenu.findUnique({
            where: { id: parentId },
            select: { parentId: true },
          });
          parentId = parent?.parentId ?? null;
        }
      }

      menus = await this.prisma.sysMenu.findMany({
        where: { id: { in: [...allMenuIds] }, status: 1, type: { in: [1, 2] } },
        orderBy: [{ sort: "asc" }, { id: "asc" }],
      });
    }

    return this.buildAuthMenuTree(menus);
  }

  private buildAuthMenuTree(menus: any[], parentId: number | null = null): any[] {
    return menus
      .filter((m) => m.parentId === parentId)
      .sort((a, b) => a.sort - b.sort)
      .map((m) => ({
        id: m.id,
        parentId: m.parentId,
        name: m.name,
        title: m.title,
        type: m.type,
        path: m.path,
        component: m.component,
        permission: m.permission,
        icon: m.icon,
        sort: m.sort,
        visible: m.visible,
        status: m.status,
        isFrame: m.isFrame,
        children: this.buildAuthMenuTree(menus, m.id),
      }));
  }
}
