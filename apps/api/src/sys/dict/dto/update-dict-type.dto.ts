import { IsString, IsInt, IsOptional, IsIn } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateDictTypeDto {
  @ApiPropertyOptional({ description: "字典名称", example: "用户状态" })
  @IsOptional()
  @IsString()
  dictName?: string;

  @ApiPropertyOptional({ description: "字典类型编码", example: "sys_user_status" })
  @IsOptional()
  @IsString()
  dictType?: string;

  @ApiPropertyOptional({ description: "状态：0停用 1启用", enum: [0, 1], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;

  @ApiPropertyOptional({ description: "备注", example: "用户状态字典" })
  @IsOptional()
  @IsString()
  remark?: string;
}
