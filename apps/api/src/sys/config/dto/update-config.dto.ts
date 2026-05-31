import { IsString, IsOptional, IsInt, IsIn, Min } from "class-validator";

export class UpdateConfigDto {
  @IsString()
  groupName: string;

  @IsString()
  configValues: string; // 传过来的 JSON 字符串

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;

  @IsOptional()
  @IsString()
  remark?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number;
}
