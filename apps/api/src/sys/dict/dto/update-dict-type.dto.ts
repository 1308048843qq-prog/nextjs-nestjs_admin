import { IsString, IsInt, IsOptional, IsIn } from "class-validator";

export class UpdateDictTypeDto {
  @IsOptional()
  @IsString()
  dictName?: string;

  @IsOptional()
  @IsString()
  dictType?: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;

  @IsOptional()
  @IsString()
  remark?: string;
}
