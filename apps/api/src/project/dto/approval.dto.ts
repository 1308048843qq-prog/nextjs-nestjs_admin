import { IsString, IsInt, IsOptional, IsIn } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

/** 审批决策（通过 / 驳回） */
export class DecideApprovalDto {
  @ApiProperty({ description: "决策：1通过 2驳回", enum: [1, 2] })
  @IsInt()
  @IsIn([1, 2])
  status: number;

  @ApiPropertyOptional({ description: "审批意见" })
  @IsOptional()
  @IsString()
  comment?: string;
}

export class QueryApprovalDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "业务类型：change / acceptance / project" })
  @IsOptional()
  @IsString()
  bizType?: string;

  @ApiPropertyOptional({ description: "状态：0待审批 1通过 2驳回" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: number;

  @ApiPropertyOptional({ description: "范围：mine 仅我待审批 / all 全部", enum: ["mine", "all"] })
  @IsOptional()
  @IsString()
  scope?: string;
}
