import { IsString, IsOptional, IsEmail } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class RegisterDto {
  @ApiProperty({ description: "用户名" })
  @IsString()
  username: string;

  @ApiProperty({ description: "密码（强度由密码策略校验）" })
  @IsString()
  password: string;

  @ApiProperty({ description: "昵称", required: false })
  @IsString()
  @IsOptional()
  nickname?: string;

  @ApiProperty({ description: "邮箱", required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ description: "手机号", required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ description: "邮箱验证码（开启注册校验邮箱时必填）", required: false })
  @IsString()
  @IsOptional()
  emailCode?: string;

  @ApiProperty({ description: "手机验证码（开启注册校验手机时必填）", required: false })
  @IsString()
  @IsOptional()
  smsCode?: string;

  @ApiProperty({ description: "验证码 key" })
  @IsString()
  captchaKey: string;

  @ApiProperty({ description: "验证码答案" })
  @IsString()
  captchaCode: string;

  @ApiProperty({ description: "租户编码", required: false })
  @IsString()
  @IsOptional()
  tenantCode?: string;
}
