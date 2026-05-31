import { IsString, IsInt, IsOptional, IsIn } from "class-validator";

export class CreateJobDto {
  @IsString()
  jobName: string;

  @IsOptional()
  @IsString()
  jobGroup?: string;

  @IsString()
  invokeTarget: string;

  @IsString()
  cronExpression: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  concurrent?: number = 1;

  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  misfirePolicy?: number = 3; // 计划错误策略(1立即 2一次 3放弃)

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 0; // 0-暂停 1-正常

  @IsOptional()
  @IsString()
  remark?: string;
}
