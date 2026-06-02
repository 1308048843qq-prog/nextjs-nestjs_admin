import { IsInt, IsOptional, IsIn } from "class-validator";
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
}

export class UpdateProjectMemberDto {
  @ApiProperty({ description: "项目角色：1负责人 2成员 3观察者", enum: [1, 2, 3] })
  @IsInt()
  @IsIn([1, 2, 3])
  roleType: number;
}
