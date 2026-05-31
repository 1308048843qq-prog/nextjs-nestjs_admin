import { IsIn, IsOptional, IsString, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class SmsCodeDto {
  @ApiProperty({ description: "手机号" })
  @IsString()
  @Matches(/^1[3-9]\d{9}$/, { message: "手机号格式不正确" })
  phone: string;

  @ApiProperty({
    description: "用途：login-登录 register-注册校验",
    required: false,
    enum: ["login", "register"],
  })
  @IsString()
  @IsOptional()
  @IsIn(["login", "register"])
  scene?: "login" | "register";
}
