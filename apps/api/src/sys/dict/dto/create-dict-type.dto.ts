import { IsString, IsInt, IsOptional, IsIn } from "class-validator";

export class CreateDictTypeDto {
  @IsString()
  dictName: string;

  @IsString()
  dictType: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @IsOptional()
  @IsString()
  remark?: string;
}
