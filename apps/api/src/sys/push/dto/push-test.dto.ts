import { IsOptional, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class PushTestDto {
  @ApiProperty({ description: "推送内容（留空用默认测试文案）", required: false })
  @IsString()
  @IsOptional()
  message?: string;
}
