import { IsString, IsNotEmpty, IsOptional, IsInt } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateTenantDto {
  @ApiProperty({ description: "租户名称" })
  @IsString()
  @IsNotEmpty()
  tenantName: string;

  @ApiProperty({ description: "租户编码" })
  @IsString()
  @IsNotEmpty()
  tenantCode: string;

  @ApiProperty({ description: "联系人", required: false })
  @IsString()
  @IsOptional()
  contactName?: string;

  @ApiProperty({ description: "联系电话", required: false })
  @IsString()
  @IsOptional()
  contactPhone?: string;

  @ApiProperty({ description: "状态：0禁用 1正常", required: false })
  @IsInt()
  @IsOptional()
  status?: number;

  @ApiProperty({ description: "备注", required: false })
  @IsString()
  @IsOptional()
  remark?: string;
}
