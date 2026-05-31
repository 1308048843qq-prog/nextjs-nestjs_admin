import { IsEmail, IsIn, IsOptional, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class EmailCodeDto {
  @ApiProperty({ description: "邮箱地址" })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: "用途：register-注册校验 reset-重置密码",
    required: false,
    enum: ["register", "reset"],
  })
  @IsString()
  @IsOptional()
  @IsIn(["register", "reset"])
  scene?: "register" | "reset";
}
