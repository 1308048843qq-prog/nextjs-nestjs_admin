import { NotFoundException } from "@nestjs/common";

/** 统一分页结果形状（与前端 @repo/shared 的 PageResult 对齐） */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Prisma 模型委托的最小结构约束，供基类调用通用方法 */
export interface CrudDelegate {
  findMany(args?: any): Promise<any[]>;
  count(args?: any): Promise<number>;
  findUnique(args: any): Promise<any>;
}

export interface PaginateArgs {
  where?: any;
  page?: number;
  pageSize?: number;
  orderBy?: any;
  select?: any;
  include?: any;
}

/**
 * 通用 CRUD 基类：收敛各模块重复的分页与“查不到即抛错”逻辑。
 *
 * 子类只需通过 `delegate` getter 暴露对应的 Prisma 模型委托
 * （如 `this.prisma.sysPost`），即可复用 `paginate` / `findOneOrThrow`，
 * 而模块特有的业务校验仍写在子类自身的方法里。
 */
export abstract class BaseCrudService {
  /** 子类提供的 Prisma 模型委托 */
  protected abstract get delegate(): CrudDelegate;

  /** 查不到记录时抛出的提示文案，子类可覆盖 */
  protected readonly notFoundMessage: string = "记录不存在";

  /** 通用分页查询，统一返回 { items, total, page, pageSize, totalPages } */
  protected async paginate<T = any>(
    args: PaginateArgs = {},
  ): Promise<PaginatedResult<T>> {
    const page = args.page && args.page > 0 ? args.page : 1;
    const pageSize = args.pageSize && args.pageSize > 0 ? args.pageSize : 10;
    const skip = (page - 1) * pageSize;

    const findArgs: any = { where: args.where, skip, take: pageSize };
    if (args.orderBy) findArgs.orderBy = args.orderBy;
    if (args.select) findArgs.select = args.select;
    if (args.include) findArgs.include = args.include;

    const [items, total] = await Promise.all([
      this.delegate.findMany(findArgs),
      this.delegate.count({ where: args.where }),
    ]);

    return {
      items: items as T[],
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /** 按 id 查询，查不到则抛 NotFoundException */
  protected async findOneOrThrow<T = any>(
    id: number,
    args: { select?: any; include?: any } = {},
  ): Promise<T> {
    const record = await this.delegate.findUnique({ where: { id }, ...args });
    if (!record) throw new NotFoundException(this.notFoundMessage);
    return record as T;
  }
}
