import { IsString, IsInt, IsOptional, Min, IsIn } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateDeptDto {
  @ApiPropertyOptional({ description: "父级部门ID", example: 0 })
  @IsOptional()
  @IsInt()
  parentId?: number;

  @ApiProperty({ description: "部门名称", example: "研发部" })
  @IsString()
  deptName: string;

  @ApiPropertyOptional({ description: "排序", example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

  @ApiPropertyOptional({ description: "负责人", example: "张三" })
  @IsOptional()
  @IsString()
  leader?: string;

  @ApiPropertyOptional({ description: "联系电话", example: "13800138000" })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: "邮箱", example: "admin@example.com" })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ description: "状态(0停用 1正常)", enum: [0, 1], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;
}
