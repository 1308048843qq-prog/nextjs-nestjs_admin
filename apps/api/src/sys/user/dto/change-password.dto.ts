import { IsString, MinLength } from "class-validator";

/** 个人中心：修改密码。 */
export class ChangePasswordDto {
  @IsString()
  @MinLength(6)
  oldPassword: string;

  @IsString()
  @MinLength(6)
  newPassword: string;
}
