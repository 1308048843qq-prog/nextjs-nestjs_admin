import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDictTypeDto } from "./dto/create-dict-type.dto";
import { UpdateDictTypeDto } from "./dto/update-dict-type.dto";
import { BaseCrudService } from "../../common/services/base-crud.service";

@Injectable()
export class DictTypeService extends BaseCrudService {
  constructor(private prisma: PrismaService) {
    super();
  }

  protected get delegate() {
    return this.prisma.sysDictType;
  }

  protected readonly notFoundMessage = "字典类型不存在";

  async findAll(name?: string, type?: string, status?: number) {
    const where: any = {};
    if (name) {
      where.dictName = { contains: name };
    }
    if (type) {
      where.dictType = { contains: type };
    }
    if (status !== undefined) {
      where.status = status;
    }

    return this.prisma.sysDictType.findMany({
      where,
      orderBy: { id: "asc" },
    });
  }

  async findOne(id: number) {
    return this.findOneOrThrow(id);
  }

  async create(dto: CreateDictTypeDto) {
    const existing = await this.prisma.sysDictType.findUnique({
      where: { dictType: dto.dictType },
    });
    if (existing) {
      throw new BadRequestException("Dict type already exists");
    }

    return this.prisma.sysDictType.create({ data: dto });
  }

  async update(id: number, dto: UpdateDictTypeDto) {
    const dictType = await this.findOne(id);

    if (dto.dictType && dto.dictType !== dictType.dictType) {
      const existing = await this.prisma.sysDictType.findUnique({
        where: { dictType: dto.dictType },
      });
      if (existing) {
        throw new BadRequestException("Dict type already exists");
      }
      // 字典数据通过 dictTypeId（不可变代理键）关联，重命名编码不影响关联，无需限制
    }

    return this.prisma.sysDictType.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    // Prevent deletion if data exists
    const dataCount = await this.prisma.sysDictData.count({
      where: { dictTypeId: id },
    });
    if (dataCount > 0) {
      throw new BadRequestException(
        "Cannot delete dict type when dictionary data exists. Delete dictionary data first.",
      );
    }

    return this.prisma.sysDictType.delete({ where: { id } });
  }
}
