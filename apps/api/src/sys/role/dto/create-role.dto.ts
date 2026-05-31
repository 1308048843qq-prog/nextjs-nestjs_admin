import { IsString, IsInt, IsOptional, IsIn } from "class-validator";

export class CreateRoleDto {
  @IsString()
  name: string;

  @IsString()
  code: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @IsOptional()
  @IsString()
  remark?: string;

  @IsOptional()
  @IsInt()
  sort?: number = 0;

  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3, 4, 5])
  dataScope?: number = 1; // 数据范围 (1全部 2自定义 3本部门 4本部门及以下 5仅本人)
}
