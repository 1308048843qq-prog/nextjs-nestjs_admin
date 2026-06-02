import { IsString, IsOptional, IsInt, IsIn, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateConfigDto {
  @ApiProperty({ description: "配置组名称", example: "security" })
  @IsString()
  groupName: string;

  @ApiProperty({ description: "配置值JSON字符串", example: '{"rsaPublicKey":"...","rsaPrivateKey":"..."}' })
  @IsString()
  configValues: string;

  @ApiPropertyOptional({ description: "状态：0停用 1启用", enum: [0, 1], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;

  @ApiPropertyOptional({ description: "备注", example: "安全配置" })
  @IsOptional()
  @IsString()
  remark?: string;

  @ApiPropertyOptional({ description: "排序", example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number;
}
