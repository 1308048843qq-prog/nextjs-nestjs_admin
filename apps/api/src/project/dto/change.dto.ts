import { IsString, IsInt, IsOptional, IsIn } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateChangeDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "变更标题", example: "新增多语言需求" })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: "变更类型（范围/进度/成本/资源 等）" })
  @IsOptional()
  @IsString()
  changeType?: string;

  @ApiPropertyOptional({ description: "变更原因" })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ description: "变更内容" })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: "影响分析" })
  @IsOptional()
  @IsString()
  impact?: string;

  @ApiPropertyOptional({ description: "审批人用户ID（提交审批时指定）" })
  @IsOptional()
  @IsInt()
  approverId?: number;
}

export class UpdateChangeDto extends PartialType(CreateChangeDto) {}

export class QueryChangeDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "状态：0待审批 1已批准 2已驳回" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: number;

  @ApiPropertyOptional({ description: "标题（模糊）" })
  @IsOptional()
  @IsString()
  title?: string;
}

/** 提交变更进入审批流 */
export class SubmitChangeDto {
  @ApiProperty({ description: "审批人用户ID" })
  @IsInt()
  approverId: number;
}
