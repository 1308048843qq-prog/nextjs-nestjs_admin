import { IsInt, IsIn } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

/** 项目状态流转入参：0草稿 1进行中 2已完成 3已关闭 */
export class ChangeProjectStatusDto {
  @ApiProperty({ description: "目标状态：0草稿 1进行中 2已完成 3已关闭", enum: [0, 1, 2, 3] })
  @IsInt()
  @IsIn([0, 1, 2, 3])
  status: number;
}
