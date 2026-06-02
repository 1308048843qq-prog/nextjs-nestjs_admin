import { IsString, IsInt, IsOptional, IsNumber, IsDateString, Min } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateTimelogDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiPropertyOptional({ description: "关联任务ID" })
  @IsOptional()
  @IsInt()
  taskId?: number;

  @ApiProperty({ description: "工时归属人用户ID" })
  @IsInt()
  userId: number;

  @ApiProperty({ description: "工时发生日期(ISO)" })
  @IsDateString()
  workDate: string;

  @ApiProperty({ description: "工时（小时）", example: 8 })
  @IsNumber()
  @Min(0)
  hours: number;

  @ApiPropertyOptional({ description: "工作内容" })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateTimelogDto extends PartialType(CreateTimelogDto) {}

export class QueryTimelogDto extends PaginationDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "工时归属人用户ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  userId?: number;
}
