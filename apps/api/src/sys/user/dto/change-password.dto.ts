import { IsString, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

/** 个人中心：修改密码。 */
export class ChangePasswordDto {
  @ApiProperty({ description: "旧密码", example: "123456" })
  @IsString()
  @MinLength(6)
  oldPassword: string;

  @ApiProperty({ description: "新密码", example: "654321" })
  @IsString()
  @MinLength(6)
  newPassword: string;
}
