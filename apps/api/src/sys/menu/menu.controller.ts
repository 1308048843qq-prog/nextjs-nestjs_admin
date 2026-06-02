import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { MenuService } from "./menu.service";
import { CreateMenuDto } from "./dto/create-menu.dto";
import { UpdateMenuDto } from "./dto/update-menu.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";

@ApiTags("sys/menu")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/menu")
export class MenuController {
  constructor(private menuService: MenuService) {}

  @Get()
  @RequirePermissions("sys:menu:list")
  @ApiOperation({ summary: "List all menus (flat)", description: "查询所有菜单列表（扁平结构）" })
  @ApiQuery({ name: "title", required: false, type: String, description: "菜单名称过滤" })
  @ApiQuery({ name: "status", required: false, type: String, description: "状态过滤（0正常 1停用）" })
  findAll(
    @Query("title") title?: string,
    @Query("status") status?: string,
  ) {
    return this.menuService.findAll({
      title,
      status: status !== undefined && status !== '' ? Number(status) : undefined,
    });
  }

  @Get("tree")
  @RequirePermissions("sys:menu:list")
  @ApiOperation({ summary: "Get menu tree", description: "查询树形菜单结构" })
  @ApiQuery({ name: "title", required: false, type: String, description: "菜单名称过滤" })
  @ApiQuery({ name: "status", required: false, type: String, description: "状态过滤（0正常 1停用）" })
  findTree(
    @Query("title") title?: string,
    @Query("status") status?: string,
  ) {
    return this.menuService.findTree({
      title,
      status: status !== undefined && status !== '' ? Number(status) : undefined,
    });
  }

  @Get(":id")
  @RequirePermissions("sys:menu:list")
  @ApiOperation({ summary: "Get menu by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.menuService.findOne(id);
  }

  @Post()
  @RequirePermissions("sys:menu:add")
  @ApiOperation({ summary: "Create menu" })
  create(@Body() dto: CreateMenuDto) {
    return this.menuService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("sys:menu:edit")
  @ApiOperation({ summary: "Update menu" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateMenuDto,
  ) {
    return this.menuService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:menu:delete")
  @ApiOperation({ summary: "Delete menu" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.menuService.remove(id);
  }
}
