import { IsString, IsInt, IsOptional, Min, IsIn } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateDictDataDto {
  @ApiProperty({ description: "字典排序", required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

  @ApiProperty({ description: "字典标签" })
  @IsString()
  dictLabel: string;

  @ApiProperty({ description: "字典键值" })
  @IsString()
  dictValue: string;

  @ApiProperty({ description: "字典类型 ID" })
  @IsInt()
  dictTypeId: number;

  @ApiProperty({ description: "字典类型编码" })
  @IsString()
  dictType: string;

  @ApiProperty({ description: "样式属性", required: false })
  @IsString()
  @IsOptional()
  cssClass?: string;

  @ApiProperty({ description: "表格回显样式", required: false })
  @IsString()
  @IsOptional()
  listClass?: string;

  @ApiProperty({ description: "是否默认值：0否 1是", required: false })
  @IsInt()
  @IsOptional()
  @IsIn([0, 1])
  isDefault?: number = 0;

  @ApiProperty({ description: "状态：0停用 1正常", required: false })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @ApiProperty({ description: "备注", required: false })
  @IsOptional()
  @IsString()
  remark?: string;
}
