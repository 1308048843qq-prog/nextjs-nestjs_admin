import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDeptDto } from "./dto/create-dept.dto";
import { UpdateDeptDto } from "./dto/update-dept.dto";

@Injectable()
export class DeptService {
  constructor(private prisma: PrismaService) {}

  // 构建过滤条件
  private buildWhere(filters?: { deptName?: string; status?: number }) {
    const where: any = {};
    if (filters?.deptName) {
      where.deptName = { contains: filters.deptName };
    }
    if (filters?.status !== undefined && filters?.status !== null) {
      where.status = filters.status;
    }
    return where;
  }

  // 查询部门平铺列表，支持按名称模糊搜索和状态精确过滤
  async findAll(filters?: { deptName?: string; status?: number }) {
    const where = this.buildWhere(filters);
    return this.prisma.sysDept.findMany({
      where,
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
  }

  // 查询部门树形结构，支持同样的过滤参数
  async findTree(filters?: { deptName?: string; status?: number }) {
    const where = this.buildWhere(filters);
    const depts = await this.prisma.sysDept.findMany({
      where,
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
    // 如果按名称过滤，层级关系可能不完整，直接返回平铺结果
    if (filters?.deptName) {
      return depts;
    }
    return this.buildTree(depts);
  }

  // 查询部门详情
  async findOne(id: number) {
    const dept = await this.prisma.sysDept.findUnique({
      where: { id },
    });
    if (!dept) throw new NotFoundException("部门不存在");
    return dept;
  }

  // 创建部门
  async create(dto: CreateDeptDto) {
    return this.prisma.sysDept.create({
      data: {
        parentId: dto.parentId ?? null,
        deptName: dto.deptName,
        sort: dto.sort ?? 0,
        leader: dto.leader,
        phone: dto.phone,
        email: dto.email,
        status: dto.status ?? 1,
      },
    });
  }

  // 更新部门
  async update(id: number, dto: UpdateDeptDto) {
    await this.findOne(id);
    return this.prisma.sysDept.update({
      where: { id },
      data: {
        parentId: dto.parentId !== undefined ? (dto.parentId ?? null) : undefined,
        deptName: dto.deptName,
        sort: dto.sort,
        leader: dto.leader,
        phone: dto.phone,
        email: dto.email,
        status: dto.status,
      },
    });
  }

  // 删除部门（硬删除）
  async remove(id: number) {
    await this.findOne(id);

    // 检查是否有子部门
    const children = await this.prisma.sysDept.findMany({
      where: { parentId: id },
    });
    if (children.length > 0) {
      throw new BadRequestException("该部门下存在子部门，请先删除子部门");
    }

    // 检查是否有关联用户
    const users = await this.prisma.sysUser.findMany({
      where: { deptId: id },
    });
    if (users.length > 0) {
      throw new BadRequestException("该部门下存在用户，请先移除关联用户");
    }

    return this.prisma.sysDept.delete({ where: { id } });
  }

  // 拖拽移动部门（调整父级和排序）
  async move(id: number, parentId: number | null, sort: number) {
    await this.findOne(id);

    // 防止将部门移到自己或自己的子部门下
    if (parentId === id) {
      throw new BadRequestException("不能将部门移动到自身下");
    }

    if (parentId !== null) {
      const descendants = await this.getAllDescendantIds(id);
      if (descendants.includes(parentId)) {
        throw new BadRequestException("不能将部门移动到其子部门下");
      }
    }

    return this.prisma.sysDept.update({
      where: { id },
      data: { parentId: parentId ?? null, sort },
    });
  }

  // 获取所有子孙部门 ID（递归）
  private async getAllDescendantIds(parentId: number): Promise<number[]> {
    const children = await this.prisma.sysDept.findMany({
      where: { parentId },
      select: { id: true },
    });
    const ids: number[] = children.map((c) => c.id);
    for (const childId of ids) {
      ids.push(...(await this.getAllDescendantIds(childId)));
    }
    return ids;
  }

  // 构建树形结构
  private buildTree(
    depts: Array<{
      id: number;
      parentId: number | null;
      [key: string]: any;
    }>,
    parentId: number | null = null,
  ): any[] {
    return depts
      .filter((d) => d.parentId === parentId)
      .map((d) => ({
        ...d,
        children: this.buildTree(depts, d.id),
      }));
  }
}
