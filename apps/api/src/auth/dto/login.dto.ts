import { IsString, IsOptional, IsIn, IsBoolean } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class LoginDto {
  @ApiProperty({ description: "登录类型", enum: ["password", "sms"], default: "password" })
  @IsString()
  @IsOptional()
  @IsIn(["password", "sms"])
  loginType?: string = "password";

  @ApiProperty({ description: "用户名（password 登录）", required: false })
  @IsString()
  @IsOptional()
  username?: string;

  @ApiProperty({ description: "密码（password 登录）", required: false })
  @IsString()
  @IsOptional()
  password?: string;

  @ApiProperty({ description: "手机号（sms 登录）", required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ description: "短信验证码（sms 登录）", required: false })
  @IsString()
  @IsOptional()
  smsCode?: string;

  @ApiProperty({ description: "图形验证码 key（启用验证码时必填）", required: false })
  @IsString()
  @IsOptional()
  captchaKey?: string;

  @ApiProperty({ description: "图形验证码答案（启用验证码时必填）", required: false })
  @IsString()
  @IsOptional()
  captchaCode?: string;

  @ApiProperty({ description: "记住我（延长令牌有效期）", required: false })
  @IsBoolean()
  @IsOptional()
  rememberMe?: boolean;

  @ApiProperty({ description: "租户编码", required: false })
  @IsString()
  @IsOptional()
  tenantCode?: string;
}
