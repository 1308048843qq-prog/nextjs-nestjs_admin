import { IsInt, IsOptional } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateAttachmentDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiPropertyOptional({ description: "所属任务ID（为空表示项目级附件）" })
  @IsOptional()
  @IsInt()
  taskId?: number;

  @ApiProperty({ description: "已上传文件的 SysFile.id" })
  @IsInt()
  fileId: number;
}

/** 附件列表查询参数：按项目或任务过滤 */
export class QueryAttachmentDto {
  @ApiPropertyOptional({ description: "所属项目ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional({ description: "所属任务ID" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  taskId?: number;
}
