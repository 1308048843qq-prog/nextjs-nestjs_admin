import { IsOptional, IsString, IsInt } from "class-validator";
import { Type } from "class-transformer";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

/** 项目台账查询参数（继承统一分页参数） */
export class QueryProjectDto extends PaginationDto {
  @ApiPropertyOptional({ description: "项目名称（模糊）" })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: "项目编号（模糊）" })
  @IsOptional()
  @IsString()
  projectNo?: string;

  @ApiPropertyOptional({ description: "项目类型" })
  @IsOptional()
  @IsString()
  projectType?: string;

  @ApiPropertyOptional({ description: "所属分组ID（含子分组，由 service 处理）" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  groupId?: number;

  @ApiPropertyOptional({ description: "状态：0草稿 1进行中 2已完成 3已关闭" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: number;

  @ApiPropertyOptional({ description: "优先级：1低 2中 3高 4紧急" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  priority?: number;
}
