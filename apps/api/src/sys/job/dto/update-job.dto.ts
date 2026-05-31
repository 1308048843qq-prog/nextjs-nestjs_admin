import { IsString, IsInt, IsOptional, IsIn } from "class-validator";

export class UpdateJobDto {
  @IsOptional()
  @IsString()
  jobName?: string;

  @IsOptional()
  @IsString()
  jobGroup?: string;

  @IsOptional()
  @IsString()
  invokeTarget?: string;

  @IsOptional()
  @IsString()
  cronExpression?: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  concurrent?: number;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;

  @IsOptional()
  @IsString()
  remark?: string;
}
