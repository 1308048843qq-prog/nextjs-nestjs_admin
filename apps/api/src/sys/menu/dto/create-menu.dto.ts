import { IsString, IsInt, IsOptional, Min, Max, IsIn } from "class-validator";

export class CreateMenuDto {
  @IsOptional()
  @IsInt()
  parentId?: number;

  @IsString()
  name: string;

  @IsString()
  title: string;

  @IsInt()
  @IsIn([1, 2, 3])
  type: number;

  @IsOptional()
  @IsString()
  path?: string;

  @IsOptional()
  @IsString()
  component?: string;

  @IsOptional()
  @IsString()
  permission?: string;

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  visible?: number = 1;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  isFrame?: number = 0;
}
