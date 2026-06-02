import { IsString, IsInt, IsOptional, IsIn, IsDateString } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateRiskDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "风险描述", example: "第三方支付接口延期交付" })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: "风险类别（字典 project_risk_category）" })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: "发生概率：1低 2中 3高", enum: [1, 2, 3] })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  probability?: number = 2;

  @ApiPropertyOptional({ description: "影响程度：1低 2中 3高", enum: [1, 2, 3] })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  impact?: number = 2;

  @ApiPropertyOptional({ description: "风险等级：1低 2中 3高 4严重", enum: [1, 2, 3, 4] })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3, 4])
  level?: number = 2;

  @ApiPropertyOptional({ description: "状态：0已识别 1应对中 2已关闭", enum: [0, 1, 2] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2])
  status?: number = 0;

  @ApiPropertyOptional({ description: "应对策略" })
  @IsOptional()
  @IsString()
  strategy?: string;

  @ApiPropertyOptional({ description: "风险负责人用户ID" })
  @IsOptional()
  @IsInt()
  ownerId?: number;

  @ApiPropertyOptional({ description: "应对截止时间(ISO)" })
  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class UpdateRiskDto extends PartialType(CreateRiskDto) {}

export class QueryRiskDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "状态：0已识别 1应对中 2已关闭" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: number;

  @ApiPropertyOptional({ description: "风险描述（模糊）" })
  @IsOptional()
  @IsString()
  title?: string;
}
