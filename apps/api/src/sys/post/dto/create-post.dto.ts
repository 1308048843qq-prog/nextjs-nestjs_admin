import { IsString, IsInt, IsOptional, Min, IsIn } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreatePostDto {
  @ApiPropertyOptional({ description: "父级岗位ID", example: 0 })
  @IsOptional()
  @IsInt()
  parentId?: number;

  @ApiProperty({ description: "岗位编码", example: "CEO" })
  @IsString()
  postCode: string;

  @ApiProperty({ description: "岗位名称", example: "董事长" })
  @IsString()
  postName: string;

  @ApiPropertyOptional({ description: "排序", example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

  @ApiPropertyOptional({ description: "状态(0停用 1正常)", enum: [0, 1], example: 1 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @ApiPropertyOptional({ description: "备注", example: "" })
  @IsOptional()
  @IsString()
  remark?: string;
}
