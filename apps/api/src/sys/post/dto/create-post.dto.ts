import { IsString, IsInt, IsOptional, Min, IsIn } from "class-validator";

export class CreatePostDto {
  @IsOptional()
  @IsInt()
  parentId?: number;

  @IsString()
  postCode: string;

  @IsString()
  postName: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @IsOptional()
  @IsString()
  remark?: string;
}
