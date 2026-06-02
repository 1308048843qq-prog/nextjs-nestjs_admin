import { IsOptional, IsString, IsInt } from "class-validator";
import { Type } from "class-transformer";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { PaginationDto } from "../../../common/dto/pagination.dto";

/** 岗位列表查询参数（继承统一分页参数） */
export class QueryPostDto extends PaginationDto {
  @ApiPropertyOptional({ description: "岗位名称", example: "董事长" })
  @IsOptional()
  @IsString()
  postName?: string;

  @ApiPropertyOptional({ description: "岗位编码", example: "CEO" })
  @IsOptional()
  @IsString()
  postCode?: string;

  @ApiPropertyOptional({ description: "状态(0停用 1正常)", enum: [0, 1] })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: number;
}
