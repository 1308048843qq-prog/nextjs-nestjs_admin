import { IsString, IsOptional, IsEmail, IsInt, IsIn } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

/** 个人中心：仅允许本人修改的基础资料字段。 */
export class UpdateProfileDto {
  @ApiPropertyOptional({ description: "昵称" })
  @IsOptional()
  @IsString()
  nickname?: string;

  @ApiPropertyOptional({ description: "邮箱" })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: "手机号" })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: "性别", enum: [0, 1, 2] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2])
  gender?: number;

  @ApiPropertyOptional({ description: "头像" })
  @IsOptional()
  @IsString()
  avatar?: string;
}
