import { IsString, IsInt, IsOptional, IsIn } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateJobDto {
  @ApiPropertyOptional({ description: "任务名称", example: "系统监控任务" })
  @IsOptional()
  @IsString()
  jobName?: string;

  @ApiPropertyOptional({ description: "任务组名", example: "DEFAULT" })
  @IsOptional()
  @IsString()
  jobGroup?: string;

  @ApiPropertyOptional({ description: "调用目标", example: "systemMonitor.run()" })
  @IsOptional()
  @IsString()
  invokeTarget?: string;

  @ApiPropertyOptional({ description: "Cron表达式", example: "0 0/5 * * * ?" })
  @IsOptional()
  @IsString()
  cronExpression?: string;

  @ApiPropertyOptional({ description: "是否并发(0禁止 1允许)", enum: [0, 1] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  concurrent?: number;

  @ApiPropertyOptional({ description: "状态(0暂停 1正常)", enum: [0, 1] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;

  @ApiPropertyOptional({ description: "备注", example: "" })
  @IsOptional()
  @IsString()
  remark?: string;
}
