import { IsEmail, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ResetPasswordDto {
  @ApiProperty({ description: "邮箱地址" })
  @IsEmail()
  email: string;

  @ApiProperty({ description: "邮箱验证码" })
  @IsString()
  code: string;

  @ApiProperty({ description: "新密码（强度由密码策略校验）" })
  @IsString()
  newPassword: string;
}
