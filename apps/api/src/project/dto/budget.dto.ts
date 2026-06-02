import { IsString, IsInt, IsOptional, IsNumber, Min } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateBudgetDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "预算条目名称", example: "研发人力" })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: "预算类别（字典 project_budget_category）" })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ description: "预算金额（元）", example: 100000 })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiPropertyOptional({ description: "备注" })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class UpdateBudgetDto extends PartialType(CreateBudgetDto) {}

export class QueryBudgetDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;
}
