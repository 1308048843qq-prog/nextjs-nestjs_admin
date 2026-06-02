import {
  IsString,
  IsInt,
  IsOptional,
  Min,
  Max,
  IsIn,
  IsDateString,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateStageDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "阶段名称", example: "需求调研" })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: "阶段负责人用户ID" })
  @IsOptional()
  @IsInt()
  ownerId?: number;

  @ApiPropertyOptional({ description: "状态：0未开始 1进行中 2已完成", enum: [0, 1, 2], example: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2])
  status?: number = 0;

  @ApiPropertyOptional({ description: "阶段进度 0-100", example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number = 0;

  @ApiPropertyOptional({ description: "是否里程碑：0否 1是", enum: [0, 1], example: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  isMilestone?: number = 0;

  @ApiPropertyOptional({ description: "计划开始时间(ISO)" })
  @IsOptional()
  @IsDateString()
  planStart?: string;

  @ApiPropertyOptional({ description: "计划结束时间(ISO)" })
  @IsOptional()
  @IsDateString()
  planEnd?: string;

  @ApiPropertyOptional({ description: "排序", example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

  @ApiPropertyOptional({ description: "备注" })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class UpdateStageDto extends PartialType(CreateStageDto) {}

/** 阶段列表查询参数（按项目过滤，不分页时返回全部） */
export class QueryStageDto extends PaginationDto {
  @ApiProperty({ description: "所属项目ID" })
  @Type(() => Number)
  @IsInt()
  projectId: number;
}
