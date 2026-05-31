import { IsString, IsOptional, IsEmail, IsInt, IsIn } from "class-validator";

/** 个人中心：仅允许本人修改的基础资料字段。 */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  nickname?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2])
  gender?: number;

  @IsOptional()
  @IsString()
  avatar?: string;
}
