import { IsNotEmpty, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class SmsTestDto {
  @ApiProperty({ description: "测试手机号" })
  @IsString()
  @IsNotEmpty()
  phone: string;
}
