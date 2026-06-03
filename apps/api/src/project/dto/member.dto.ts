import { IsInt, IsOptional, IsIn, IsNumber, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateProjectMemberDto {
  @ApiProperty({ description: "所属项目ID" })
  @IsInt()
  projectId: number;

  @ApiProperty({ description: "成员用户ID" })
  @IsInt()
  userId: number;

  @ApiPropertyOptional({ description: "项目角色：1负责人 2成员 3观察者", enum: [1, 2, 3], example: 2 })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  roleType?: number = 2;

  @ApiPropertyOptional({ description: "人员费率（元/工时，用于实际人力成本推算）", example: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  costRate?: number;
}

export class UpdateProjectMemberDto {
  @ApiPropertyOptional({ description: "项目角色：1负责人 2成员 3观察者", enum: [1, 2, 3] })
  @IsOptional()
  @IsInt()
  @IsIn([1, 2, 3])
  roleType?: number;

  @ApiPropertyOptional({ description: "人员费率（元/工时）", example: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  costRate?: number;
}
