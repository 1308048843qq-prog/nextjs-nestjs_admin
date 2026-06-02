import { IsString, IsInt, IsOptional, IsEmail, MinLength, IsIn, IsArray, IsNumber } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateUserDto {
  @ApiProperty({ description: "用户名", example: "admin" })
  @IsString()
  username: string;

  @ApiProperty({ description: "密码", example: "123456" })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ description: "昵称", example: "管理员" })
  @IsOptional()
  @IsString()
  nickname?: string;

  @ApiPropertyOptional({ description: "邮箱", example: "admin@example.com" })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: "头像" })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiPropertyOptional({ description: "手机号", example: "13800138000" })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: "性别", enum: [0, 1, 2], example: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2])
  gender?: number = 0;

  @ApiPropertyOptional({ description: "状态", enum: [0, 1], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @ApiPropertyOptional({ description: "部门ID", example: 1 })
  @IsOptional()
  @IsInt()
  deptId?: number;

  @ApiPropertyOptional({ description: "角色ID列表", example: [1] })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  roleIds?: number[];

  @ApiPropertyOptional({ description: "岗位ID列表", example: [1] })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  postIds?: number[];

  @ApiPropertyOptional({ description: "备注" })
  @IsOptional()
  @IsString()
  remark?: string;

  @ApiPropertyOptional({ description: "用户类型" })
  @IsOptional()
  @IsString()
  userType?: string;

  @ApiPropertyOptional({ description: "是否离职", enum: [0, 1], example: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  isQuit?: number = 0;

  @ApiPropertyOptional({ description: "微信OpenID" })
  @IsOptional()
  @IsString()
  openId?: string;
}
