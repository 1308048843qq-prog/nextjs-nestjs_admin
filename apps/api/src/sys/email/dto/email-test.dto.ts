import { IsEmail } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class EmailTestDto {
  @ApiProperty({ description: "测试收件邮箱" })
  @IsEmail()
  to: string;
}
