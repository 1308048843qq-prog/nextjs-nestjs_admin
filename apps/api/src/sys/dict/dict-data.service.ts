import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { RequestContext } from "../../common/context/request-context";
import { CreateDictDataDto } from "./dto/create-dict-data.dto";
import { UpdateDictDataDto } from "./dto/update-dict-data.dto";
import { BaseCrudService } from "../../common/services/base-crud.service";

@Injectable()
export class DictDataService extends BaseCrudService {
  constructor(private prisma: PrismaService) {
    super();
  }

  protected get delegate() {
    return this.prisma.sysDictData;
  }

  protected readonly notFoundMessage = "字典数据不存在";

  async findAll(dictTypeId?: number, label?: string, status?: number) {
    const where: any = {};
    if (dictTypeId !== undefined) {
      // 级联防越权校验：校验对应的字典类型在当前租户下是否存在且已被授权
      const typeExists = await this.prisma.sysDictType.findUnique({
        where: { id: dictTypeId },
      });
      if (!typeExists) {
        throw new BadRequestException(
          `Dict type '${dictTypeId}' does not exist or unauthorized.`,
        );
      }
      where.dictTypeId = dictTypeId;
    }
    if (label) {
      where.dictLabel = { contains: label };
    }
    if (status !== undefined) {
      where.status = status;
    }

    return this.prisma.sysDictData.findMany({
      where,
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
  }

  // 公共接口：按字典类型编码（如 sys_user_sex）取启用的字典值，通过关联过滤
  async findByType(typeCode: string) {
    // 级联租户拦截：首先根据当前租户上下文查询出有权读取的 SysDictType
    const typeExists = await this.prisma.sysDictType.findFirst({
      where: { dictType: typeCode },
    });
    if (!typeExists) {
      return []; // 若字典类型不存在或属于其它租户，优雅进行直接熔断，防御级联穿透越权
    }

    return this.prisma.sysDictData.findMany({
      where: { dictTypeId: typeExists.id, status: 1 },
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
  }

  async findOne(id: number) {
    const dictData = await this.findOneOrThrow<any>(id, {
      include: { type: true },
    });

    // 多租户级联鉴权校验：如果处于 Web 上下文，强力校验其绑定的 SysDictType 租户归属
    const ctx = RequestContext.get();
    if (ctx && !ctx.isSuperAdmin && ctx.userId !== 0 && dictData.type?.tenantId !== ctx.tenantId) {
      throw new NotFoundException("字典数据不存在");
    }

    return dictData;
  }

  async create(dto: CreateDictDataDto) {
    // Verify type exists
    const typeExists = await this.prisma.sysDictType.findUnique({
      where: { id: dto.dictTypeId },
    });
    if (!typeExists) {
      throw new BadRequestException(
        `Dict type '${dto.dictTypeId}' does not exist.`,
      );
    }

    return this.prisma.sysDictData.create({ data: dto });
  }

  async update(id: number, dto: UpdateDictDataDto) {
    await this.findOne(id);

    if (dto.dictTypeId !== undefined) {
      const typeExists = await this.prisma.sysDictType.findUnique({
        where: { id: dto.dictTypeId },
      });
      if (!typeExists) {
        throw new BadRequestException(
          `Dict type '${dto.dictTypeId}' does not exist.`,
        );
      }
    }

    return this.prisma.sysDictData.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.sysDictData.delete({ where: { id } });
  }
}

