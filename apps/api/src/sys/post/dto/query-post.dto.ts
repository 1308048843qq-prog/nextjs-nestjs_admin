import { IsOptional, IsString, IsInt } from "class-validator";
import { Type } from "class-transformer";
import { PaginationDto } from "../../../common/dto/pagination.dto";

/** 岗位列表查询参数（继承统一分页参数） */
export class QueryPostDto extends PaginationDto {
  @IsOptional()
  @IsString()
  postName?: string;

  @IsOptional()
  @IsString()
  postCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: number;
}
