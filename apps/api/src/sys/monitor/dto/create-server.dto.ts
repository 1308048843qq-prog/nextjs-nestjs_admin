import { IsString, IsNotEmpty, IsNumber, IsOptional, Max, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateServerDto {
  @ApiProperty({ description: "服务器名称", example: "生产服务器" })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: "服务器地址", example: "192.168.1.100" })
  @IsString()
  @IsNotEmpty()
  host: string;

  @ApiProperty({ description: "端口号", example: 22, minimum: 1, maximum: 65535 })
  @IsNumber()
  @Min(1)
  @Max(65535)
  port: number;

  @ApiProperty({ description: "用户名", example: "root" })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiPropertyOptional({ description: "认证类型", example: 0 })
  @IsNumber()
  @IsOptional()
  authType?: number;

  @ApiPropertyOptional({ description: "密码" })
  @IsString()
  @IsOptional()
  password?: string;

  @ApiPropertyOptional({ description: "私钥" })
  @IsString()
  @IsOptional()
  privateKey?: string;

  @ApiPropertyOptional({ description: "私钥口令" })
  @IsString()
  @IsOptional()
  passphrase?: string;

  @ApiPropertyOptional({ description: "描述", example: "生产环境主服务器" })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: "状态", example: 1 })
  @IsNumber()
  @IsOptional()
  status?: number;

  @ApiPropertyOptional({ description: "排序", example: 0 })
  @IsNumber()
  @IsOptional()
  sort?: number;
}
