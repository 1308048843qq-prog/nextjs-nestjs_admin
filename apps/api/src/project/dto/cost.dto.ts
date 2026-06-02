import { IsString, IsInt, IsOptional, IsNumber, IsDateString, IsIn, Min } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateCostDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "成本条目名称", example: "云服务器采购" })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: "关联预算条目ID" })
  @IsOptional()
  @IsInt()
  budgetId?: number;

  @ApiPropertyOptional({ description: "成本类别" })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ description: "实际金额（元）", example: 8000 })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiPropertyOptional({ description: "发生日期(ISO)" })
  @IsOptional()
  @IsDateString()
  costDate?: string;

  @ApiPropertyOptional({ description: "来源：0手工 1工时折算", enum: [0, 1] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  source?: number = 0;

  @ApiPropertyOptional({ description: "备注" })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class UpdateCostDto extends PartialType(CreateCostDto) {}

export class QueryCostDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "关联预算条目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  budgetId?: number;
}
