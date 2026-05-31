import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDictDataDto } from "./dto/create-dict-data.dto";
import { UpdateDictDataDto } from "./dto/update-dict-data.dto";

@Injectable()
export class DictDataService {
  constructor(private prisma: PrismaService) {}

  async findAll(dictTypeId?: number, label?: string, status?: number) {
    const where: any = {};
    if (dictTypeId !== undefined) {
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
    return this.prisma.sysDictData.findMany({
      where: { type: { dictType: typeCode }, status: 1 },
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
  }

  async findOne(id: number) {
    const dictData = await this.prisma.sysDictData.findUnique({ where: { id } });
    if (!dictData) throw new NotFoundException("Dict data not found");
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
