import { IsString, IsInt, IsOptional, IsIn, IsArray } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateNoticeDto {
  @ApiProperty({ description: "通知标题", example: "系统维护通知" })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: "通知内容", example: "系统将于今晚22:00进行维护" })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: "通知类型：1通知 2公告", enum: [1, 2], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2])
  noticeType?: number = 1;

  @ApiPropertyOptional({ description: "推送渠道", example: ["station", "email", "sms"] })
  @IsOptional()
  @IsArray()
  channels?: string[];

  @ApiPropertyOptional({ description: "目标类型：1指定用户 2按部门 3全部", enum: [1, 2, 3], example: 3 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  targetType?: number = 3;

  @ApiPropertyOptional({ description: "目标ID列表（用户ID或部门ID）", example: [1, 2, 3] })
  @IsOptional()
  @IsArray()
  targetIds?: any[];

  @ApiPropertyOptional({ description: "状态：0草稿 1发布", enum: [0, 1], example: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 0;
}
