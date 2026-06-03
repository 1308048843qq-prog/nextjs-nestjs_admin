import { IsString, IsInt, IsOptional, Min } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";

export class CreateProjectGroupDto {
  @ApiPropertyOptional({ description: "上级分组ID（留空为顶级分组）" })
  @IsOptional()
  @IsInt()
  parentId?: number;

  @ApiProperty({ description: "分组名称", example: "交付类项目" })
  @IsString()
  name: string;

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

export class UpdateProjectGroupDto extends PartialType(CreateProjectGroupDto) {}

/** 分组树查询参数 */
export class QueryProjectGroupDto {
  @ApiPropertyOptional({ description: "名称（模糊）" })
  @IsOptional()
  @IsString()
  name?: string;
}
