import {
  IsString,
  IsInt,
  IsOptional,
  Min,
  Max,
  IsIn,
  IsDateString,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateTaskDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiPropertyOptional({ description: "所属阶段ID" })
  @IsOptional()
  @IsInt()
  stageId?: number;

  @ApiPropertyOptional({ description: "上级任务ID（任务树）" })
  @IsOptional()
  @IsInt()
  parentId?: number;

  @ApiPropertyOptional({ description: "任务类型：1任务组(分组线) 2任务(线) 3里程碑(点)", enum: [1, 2, 3], example: 2 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  taskType?: number = 2;

  @ApiProperty({ description: "任务标题", example: "完成首页设计稿" })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: "任务描述" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: "任务负责人用户ID" })
  @IsOptional()
  @IsInt()
  assigneeId?: number;

  @ApiPropertyOptional({ description: "优先级：1低 2中 3高 4紧急", enum: [1, 2, 3, 4], example: 2 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3, 4])
  priority?: number = 2;

  @ApiPropertyOptional({ description: "状态：0待处理 1进行中 2已完成 3已关闭", enum: [0, 1, 2, 3], example: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2, 3])
  status?: number = 0;

  @ApiPropertyOptional({ description: "完成度 0-100", example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number = 0;

  @ApiPropertyOptional({ description: "计划开始时间(ISO，甘特图起点)" })
  @IsOptional()
  @IsDateString()
  planStart?: string;

  @ApiPropertyOptional({ description: "截止时间(ISO)" })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional({ description: "排序", example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

  @ApiPropertyOptional({ description: "备注" })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class UpdateTaskDto extends PartialType(CreateTaskDto) {}

export class ChangeTaskStatusDto {
  @ApiProperty({ description: "目标状态：0待处理 1进行中 2已完成 3已关闭", enum: [0, 1, 2, 3] })
  @IsInt()
  @IsIn([0, 1, 2, 3])
  status: number;
}

/** 创建任务依赖（前置任务 -> 后置任务） */
export class CreateTaskDependencyDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "前置任务ID（predecessor）" })
  @IsInt()
  fromTaskId: number;

  @ApiProperty({ description: "后置任务ID（successor）" })
  @IsInt()
  toTaskId: number;

  @ApiPropertyOptional({ description: "依赖类型：1 FS 2 SS 3 FF 4 SF", enum: [1, 2, 3, 4], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3, 4])
  type?: number = 1;
}

/** 任务列表查询参数 */
export class QueryTaskDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "所属阶段ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  stageId?: number;

  @ApiPropertyOptional({ description: "负责人用户ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  assigneeId?: number;

  @ApiPropertyOptional({ description: "状态：0待处理 1进行中 2已完成 3已关闭" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: number;

  @ApiPropertyOptional({ description: "任务类型：1任务组 2任务 3里程碑" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn([1, 2, 3])
  taskType?: number;

  @ApiPropertyOptional({ description: "标题（模糊）" })
  @IsOptional()
  @IsString()
  title?: string;
}

/** 我的任务查询参数 */
export class QueryMyTaskDto extends PaginationDto {
  @ApiPropertyOptional({
    description: "范围：pending待处理 doing进行中 done已完成 overdue已延期 all全部",
    enum: ["pending", "doing", "done", "overdue", "all"],
  })
  @IsOptional()
  @IsString()
  scope?: string;
}
