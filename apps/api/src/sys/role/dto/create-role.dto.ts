import { IsString, IsInt, IsOptional, IsIn } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateRoleDto {
  @ApiProperty({ description: "角色名称", example: "管理员" })
  @IsString()
  name: string;

  @ApiProperty({ description: "角色编码", example: "admin" })
  @IsString()
  code: string;

  @ApiPropertyOptional({ description: "状态", enum: [0, 1], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @ApiPropertyOptional({ description: "备注" })
  @IsOptional()
  @IsString()
  remark?: string;

  @ApiPropertyOptional({ description: "排序", example: 0 })
  @IsOptional()
  @IsInt()
  sort?: number = 0;

  @ApiPropertyOptional({ description: "数据范围", enum: [1, 2, 3, 4, 5], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3, 4, 5])
  dataScope?: number = 1; // 数据范围 (1全部 2自定义 3本部门 4本部门及以下 5仅本人)
}
