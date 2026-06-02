import { IsString, IsInt } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

export class CreateCommentDto {
  @ApiProperty({ description: "所属任务ID" })
  @IsInt()
  taskId: number;

  @ApiProperty({ description: "评论内容", example: "已完成接口联调，请复核" })
  @IsString()
  content: string;
}

export class UpdateCommentDto {
  @ApiProperty({ description: "评论内容" })
  @IsString()
  content: string;
}

/** 评论列表查询参数（按任务过滤） */
export class QueryCommentDto extends PaginationDto {
  @ApiProperty({ description: "所属任务ID" })
  @Type(() => Number)
  @IsInt()
  taskId: number;
}
