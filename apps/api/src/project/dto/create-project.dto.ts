import {
  IsString,
  IsInt,
  IsOptional,
  Min,
  Max,
  IsIn,
  IsDateString,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateProjectDto {
  @ApiPropertyOptional({ description: "项目编号（留空则自动生成）", example: "PRJ-202606-001" })
  @IsOptional()
  @IsString()
  projectNo?: string;

  @ApiProperty({ description: "项目名称", example: "企业官网重构" })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: "所属分组ID（ProjectGroup.id）" })
  @IsOptional()
  @IsInt()
  groupId?: number;

  @ApiPropertyOptional({ description: "项目类型（字典 project_type）", example: "delivery" })
  @IsOptional()
  @IsString()
  projectType?: string;

  @ApiPropertyOptional({ description: "优先级：1低 2中 3高 4紧急", enum: [1, 2, 3, 4], example: 2 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3, 4])
  priority?: number = 2;

  @ApiPropertyOptional({ description: "状态：0草稿 1进行中 2已完成 3已关闭", enum: [0, 1, 2, 3], example: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2, 3])
  status?: number = 0;

  @ApiPropertyOptional({ description: "项目负责人用户ID", example: 1 })
  @IsOptional()
  @IsInt()
  ownerId?: number;

  @ApiPropertyOptional({ description: "项目目标 / 描述" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: "整体进度 0-100", example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number = 0;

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
