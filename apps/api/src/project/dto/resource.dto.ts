import { IsString, IsInt, IsOptional, IsDateString, Min, Max } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateResourceDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "投入人员用户ID" })
  @IsInt()
  userId: number;

  @ApiPropertyOptional({ description: "投入角色 / 岗位" })
  @IsOptional()
  @IsString()
  roleName?: string;

  @ApiPropertyOptional({ description: "投入百分比 0-100", example: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  allocationPct?: number = 100;

  @ApiPropertyOptional({ description: "投入开始时间(ISO)" })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: "投入结束时间(ISO)" })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: "备注" })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class UpdateResourceDto extends PartialType(CreateResourceDto) {}

export class QueryResourceDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "投入人员用户ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  userId?: number;
}
