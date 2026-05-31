import { IsString, IsInt, IsOptional, Min, IsIn } from "class-validator";

export class UpdateDeptDto {
  @IsOptional()
  @IsInt()
  parentId?: number;

  @IsOptional()
  @IsString()
  deptName?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number;

  @IsOptional()
  @IsString()
  leader?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;
}
