import { IsString, IsInt, IsOptional, IsIn, IsDateString } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateIssueDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiPropertyOptional({ description: "关联任务ID" })
  @IsOptional()
  @IsInt()
  taskId?: number;

  @ApiProperty({ description: "问题标题", example: "登录页在移动端样式错位" })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: "问题描述" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: "优先级：1低 2中 3高 4紧急", enum: [1, 2, 3, 4] })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3, 4])
  priority?: number = 2;

  @ApiPropertyOptional({ description: "状态：0待处理 1处理中 2已解决 3已关闭", enum: [0, 1, 2, 3] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1, 2, 3])
  status?: number = 0;

  @ApiPropertyOptional({ description: "处理人用户ID" })
  @IsOptional()
  @IsInt()
  assigneeId?: number;

  @ApiPropertyOptional({ description: "截止时间(ISO)" })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional({ description: "解决方案" })
  @IsOptional()
  @IsString()
  resolution?: string;
}

export class UpdateIssueDto extends PartialType(CreateIssueDto) {}

export class QueryIssueDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "状态：0待处理 1处理中 2已解决 3已关闭" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: number;

  @ApiPropertyOptional({ description: "标题（模糊）" })
  @IsOptional()
  @IsString()
  title?: string;
}
