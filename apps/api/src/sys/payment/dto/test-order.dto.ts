import { IsNumber, IsOptional, IsString, Min } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class TestOrderDto {
  @ApiProperty({ description: "金额（元）", required: false })
  @IsOptional()
  @IsNumber()
  @Min(0.01)
  amount?: number;

  @ApiProperty({ description: "订单标题", required: false })
  @IsOptional()
  @IsString()
  subject?: string;
}
