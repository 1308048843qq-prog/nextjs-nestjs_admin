import { IsString, IsInt, IsOptional, IsEmail, MinLength, IsIn, IsArray, IsNumber } from "class-validator";

export class CreateUserDto {
  @IsString()
  username: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsOptional()
  @IsString()
  nickname?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2])
  gender?: number = 0;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @IsOptional()
  @IsInt()
  deptId?: number;

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  roleIds?: number[];

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  postIds?: number[];

  @IsOptional()
  @IsString()
  remark?: string;

  @IsOptional()
  @IsString()
  userType?: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  isQuit?: number = 0;

  @IsOptional()
  @IsString()
  openId?: string;
}
