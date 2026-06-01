import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsNumber, IsString } from "class-validator";

export class SliderVerifyDto {
  @ApiProperty({ description: "滑块缓存 Key", example: "captcha:slider:123456" })
  @IsString()
  @IsNotEmpty()
  captchaKey: string;

  @ApiProperty({ description: "滑动的百分比 (0-100)", example: 65.4 })
  @IsNumber()
  @IsNotEmpty()
  xPercent: number;
}
