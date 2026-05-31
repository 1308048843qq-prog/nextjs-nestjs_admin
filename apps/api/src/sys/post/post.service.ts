import {
  Injectable,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { BaseCrudService } from "../../common/services/base-crud.service";
import { CreatePostDto } from "./dto/create-post.dto";
import { UpdatePostDto } from "./dto/update-post.dto";
import { QueryPostDto } from "./dto/query-post.dto";

@Injectable()
export class PostService extends BaseCrudService {
  constructor(private prisma: PrismaService) {
    super();
  }

  /** 暴露岗位模型委托供基类通用方法使用 */
  protected get delegate() {
    return this.prisma.sysPost;
  }

  protected readonly notFoundMessage = "岗位不存在";

  // 分页查询岗位列表，支持按岗位名称、岗位编码模糊搜索和状态精确过滤
  async findAll(query: QueryPostDto) {
    const where: any = {};
    if (query.postName) {
      where.postName = { contains: query.postName };
    }
    if (query.postCode) {
      where.postCode = { contains: query.postCode };
    }
    if (query.status !== undefined && query.status !== null) {
      where.status = query.status;
    }

    return this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
  }

  // 根据 ID 查询岗位详情
  async findOne(id: number) {
    return this.findOneOrThrow(id);
  }

  // 创建岗位，检查 postCode 唯一性
  async create(dto: CreatePostDto) {
    const existing = await this.prisma.sysPost.findUnique({
      where: { postCode: dto.postCode },
    });
    if (existing) {
      throw new BadRequestException("岗位编码已存在");
    }

    return this.prisma.sysPost.create({ data: dto });
  }

  // 更新岗位，若修改了 postCode 则检查唯一性
  async update(id: number, dto: UpdatePostDto) {
    await this.findOne(id);

    if (dto.postCode) {
      const existing = await this.prisma.sysPost.findFirst({
        where: { postCode: dto.postCode, NOT: { id } },
      });
      if (existing) {
        throw new BadRequestException("岗位编码已存在");
      }
    }

    return this.prisma.sysPost.update({
      where: { id },
      data: dto,
    });
  }

  // 查询岗位树形结构
  async findTree() {
    const posts = await this.prisma.sysPost.findMany({
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
    return this.buildTree(posts);
  }

  private buildTree(
    posts: Array<{ id: number; parentId: number | null; [key: string]: any }>,
    parentId: number | null = null,
  ): any[] {
    return posts
      .filter((p) => (p.parentId ?? null) === parentId)
      .map((p) => ({
        ...p,
        children: this.buildTree(posts, p.id),
      }));
  }

  // 删除岗位，检查是否有关联用户
  async remove(id: number) {
    await this.findOne(id);

    const count = await this.prisma.sysUserPost.count({ where: { postId: id } });
    if (count > 0) {
      throw new BadRequestException(
        "该岗位已分配用户，请先解除用户关联后再删除",
      );
    }

    return this.prisma.sysPost.delete({ where: { id } });
  }

  // 移动岗位关系
  async move(id: number, parentId: number | null) {
    await this.findOne(id);
    if (parentId !== null && parentId !== 0) {
      const parent = await this.findOne(parentId);
      if (!parent) {
        throw new BadRequestException("父岗位不存在");
      }
      if (parentId === id) {
        throw new BadRequestException("不能将自己设为父岗位");
      }
    }

    return this.prisma.sysPost.update({
      where: { id },
      data: { parentId: parentId === 0 ? null : parentId },
    });
  }
}
