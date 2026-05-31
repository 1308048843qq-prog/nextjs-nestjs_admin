import { IsString, IsInt, IsOptional, Min, IsIn } from "class-validator";

export class CreateDeptDto {
  @IsOptional()
  @IsInt()
  parentId?: number;

  @IsString()
  deptName: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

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
  status?: number = 1;
}
