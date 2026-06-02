import { IsString, IsInt, IsOptional, Min, IsIn } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateMenuDto {
  @ApiPropertyOptional({ description: "父菜单ID (0表示顶级菜单)", example: 0 })
  @IsOptional()
  @IsInt()
  parentId?: number;

  @ApiProperty({ description: "路由物理路径标识 (唯一英文标识，用作前端路由匹配与页面组件隔离)", example: "user" })
  @IsString()
  name: string;

  @ApiProperty({
    description: "菜单标题国际化标识 (必须且仅能使用英文点路径 i18n Key，绝对严禁硬编码中文，如 'system.menu.user'，前端渲染时将通过 t(title) 动态翻译)",
    example: "system.menu.user"
  })
  @IsString()
  title: string;

  @ApiProperty({ description: "类型 (1:目录 2:菜单 3:按钮)", example: 2, enum: [1, 2, 3] })
  @IsInt()
  @IsIn([1, 2, 3])
  type: number;

  @ApiPropertyOptional({ description: "路由地址 (如 system/user)", example: "user" })
  @IsOptional()
  @IsString()
  path?: string;

  @ApiPropertyOptional({ description: "组件路径 (如 system/user/page)", example: "system/user/page" })
  @IsOptional()
  @IsString()
  component?: string;

  @ApiPropertyOptional({ description: "权限标识 (如 sys:user:list)", example: "sys:user:list" })
  @IsOptional()
  @IsString()
  permission?: string;

  @ApiPropertyOptional({ description: "图标名称 (使用 Lucide 标准矢量图标库英文名)", example: "user" })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({ description: "显示顺序 (数值越小越靠前)", example: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sort?: number = 0;

  @ApiPropertyOptional({ description: "显示状态 (0正常 1隐藏)", example: 0, enum: [0, 1] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  visible?: number = 1;

  @ApiPropertyOptional({ description: "菜单状态 (0正常 1停用)", example: 0, enum: [0, 1] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number = 1;

  @ApiPropertyOptional({ description: "是否为外链 (0否 1是)", example: 0, enum: [0, 1] })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  isFrame?: number = 0;
}
