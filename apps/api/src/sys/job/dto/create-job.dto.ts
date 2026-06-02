import { IsString, IsInt, IsOptional, IsIn } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateJobDto {
  @ApiProperty({ description: "任务名称", example: "系统监控任务" })
  @IsString()
  jobName: string;

  @ApiPropertyOptional({ description: "任务组名", example: "DEFAULT" })
  @IsOptional()
  @IsString()
  jobGroup?: string;

  @ApiProperty({ description: "调用目标", example: "systemMonitor.run()" })
  @IsString()
  invokeTarget: string;

  @ApiProperty({ description: "Cron表达式", example: "0 0/5 * * * ?" })
  @IsString()
  cronExpression: string;

  @ApiPropertyOptional({ description: "是否并发(0禁止 1允许)", enum: [0, 1], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  concurrent?: number = 1;

  @ApiPropertyOptional({ description: "计划错误策略(1立即 2一次 3放弃)", enum: [1, 2, 3], example: 3 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  misfirePolicy?: number = 3;

  @ApiPropertyOptional({ description: "状态(0暂停 1正常)", enum: [0, 1], example: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 0;

  @ApiPropertyOptional({ description: "备注", example: "" })
  @IsOptional()
  @IsString()
  remark?: string;
}
