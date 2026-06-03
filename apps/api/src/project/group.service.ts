import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import {
  CreateProjectGroupDto,
  UpdateProjectGroupDto,
  QueryProjectGroupDto,
} from "./dto/group.dto";

interface GroupRow {
  id: number;
  parentId: number | null;
  name: string;
  sort: number;
  remark: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface GroupNode extends GroupRow {
  children: GroupNode[];
  projectCount: number;
}

@Injectable()
export class ProjectGroupService extends BaseCrudService {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectGroup;
  }

  protected readonly notFoundMessage = "项目分组不存在";

  // 扁平列表（用于下拉选项），按 sort 升序
  async findFlat(query: QueryProjectGroupDto) {
    const where: Record<string, unknown> = {};
    if (query.name) where.name = { contains: query.name };
    return this.prisma.projectGroup.findMany({
      where,
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
  }

  // 分组树：含每个分组直接关联的项目数量
  async tree(query: QueryProjectGroupDto): Promise<GroupNode[]> {
    const rows = (await this.prisma.projectGroup.findMany({
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    })) as GroupRow[];

    const counts = await this.prisma.project.groupBy({
      by: ["groupId"],
      where: { groupId: { not: null } },
      _count: { _all: true },
    });
    const countMap = new Map<number, number>(
      counts
        .filter((c) => c.groupId != null)
        .map((c) => [c.groupId as number, c._count._all]),
    );

    const map = new Map<number, GroupNode>();
    rows.forEach((r) =>
      map.set(r.id, {
        ...r,
        children: [],
        projectCount: countMap.get(r.id) ?? 0,
      }),
    );

    const roots: GroupNode[] = [];
    map.forEach((node) => {
      if (node.parentId != null && map.has(node.parentId)) {
        map.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });

    // 名称过滤：命中节点或其任意子孙命中即保留
    if (query.name) {
      const keyword = query.name;
      const prune = (nodes: GroupNode[]): GroupNode[] =>
        nodes
          .map((n) => ({ ...n, children: prune(n.children) }))
          .filter((n) => n.name.includes(keyword) || n.children.length > 0);
      return prune(roots);
    }

    return roots;
  }

  async findOne(id: number) {
    return this.findOneOrThrow<GroupRow>(id);
  }

  async create(dto: CreateProjectGroupDto) {
    if (dto.parentId) await this.ensureGroup(dto.parentId);
    return this.prisma.projectGroup.create({
      data: {
        parentId: dto.parentId ?? null,
        name: dto.name,
        sort: dto.sort ?? 0,
        remark: dto.remark ?? null,
      },
    });
  }

  async update(id: number, dto: UpdateProjectGroupDto) {
    await this.findOneOrThrow(id);
    if (dto.parentId !== undefined && dto.parentId !== null) {
      if (dto.parentId === id) {
        throw new BadRequestException("上级分组不能是自身");
      }
      await this.ensureGroup(dto.parentId);
      if (await this.isDescendant(id, dto.parentId)) {
        throw new BadRequestException("上级分组不能是自己的子孙分组");
      }
    }
    return this.prisma.projectGroup.update({
      where: { id },
      data: {
        parentId: dto.parentId,
        name: dto.name,
        sort: dto.sort,
        remark: dto.remark,
      },
    });
  }

  // 删除分组：存在子分组或已关联项目时拦截
  async remove(id: number) {
    await this.findOneOrThrow(id);
    const childCount = await this.prisma.projectGroup.count({ where: { parentId: id } });
    if (childCount > 0) throw new BadRequestException("请先删除子分组");
    const projectCount = await this.prisma.project.count({ where: { groupId: id } });
    if (projectCount > 0) throw new BadRequestException("该分组下仍有项目，无法删除");
    await this.prisma.projectGroup.delete({ where: { id } });
    return { id };
  }

  private async ensureGroup(id: number) {
    const group = await this.prisma.projectGroup.findUnique({ where: { id } });
    if (!group) throw new BadRequestException("上级分组不存在");
  }

  // 判断 candidateParentId 是否为 id 的子孙（防止形成环）
  private async isDescendant(id: number, candidateParentId: number): Promise<boolean> {
    const all = await this.prisma.projectGroup.findMany({
      select: { id: true, parentId: true },
    });
    const childrenMap = new Map<number, number[]>();
    all.forEach((g) => {
      if (g.parentId != null) {
        const arr = childrenMap.get(g.parentId) ?? [];
        arr.push(g.id);
        childrenMap.set(g.parentId, arr);
      }
    });
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      const children = childrenMap.get(cur) ?? [];
      if (children.includes(candidateParentId)) return true;
      stack.push(...children);
    }
    return false;
  }
}
