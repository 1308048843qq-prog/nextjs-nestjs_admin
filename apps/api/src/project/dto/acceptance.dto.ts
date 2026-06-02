import { IsString, IsInt, IsOptional, IsIn } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateAcceptanceDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "验收标题", example: "一期交付验收" })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: "验收内容 / 标准" })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: "验收人用户ID" })
  @IsOptional()
  @IsInt()
  acceptorId?: number;
}

export class UpdateAcceptanceDto extends PartialType(CreateAcceptanceDto) {}

/** 验收结论提交 */
export class DecideAcceptanceDto {
  @ApiProperty({ description: "结论：1通过 2不通过", enum: [1, 2] })
  @IsInt()
  @IsIn([1, 2])
  conclusion: number;

  @ApiPropertyOptional({ description: "验收说明" })
  @IsOptional()
  @IsString()
  content?: string;
}

export class QueryAcceptanceDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "结论：0未验收 1通过 2不通过" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  conclusion?: number;
}
