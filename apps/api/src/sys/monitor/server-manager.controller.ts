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
  BadRequestException,
} from "@nestjs/common";
import { ServerManagerService } from "./server-manager.service";
import { CreateServerDto } from "./dto/create-server.dto";
import { UpdateServerDto } from "./dto/update-server.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/monitor/server-manager")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/monitor/server-manager")
export class ServerManagerController {
  constructor(private readonly service: ServerManagerService) {}

  @Get()
  @RequirePermissions("monitor:server:list")
  @ApiOperation({ summary: "system.swagger.serverManager.findAll" })
  findAll(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("name") name?: string,
    @Query("host") host?: string,
  ) {
    const p = Number(page) || 1;
    const ps = Number(pageSize) || 10;
    return this.service.findAll({ page: p, pageSize: ps, name, host });
  }

  @Get("all")
  @RequirePermissions("monitor:server:list")
  @ApiOperation({ summary: "system.swagger.serverManager.findAllSimple" })
  findAllSimple() {
    return this.service.findAllSimple();
  }

  // 批量删除放置于 :id 之前，避开拦截
  @Delete("batch")
  @RequirePermissions("monitor:server:delete")
  @ApiOperation({ summary: "system.swagger.serverManager.batchRemove" })
  batchRemove(@Body("ids") ids: number[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException("请选择要删除的服务器");
    }
    return this.service.batchRemove(ids);
  }

  // 参数化测试放置于 :id 之前，避开拦截
  @Post("test")
  @RequirePermissions("monitor:server:edit")
  @ApiOperation({ summary: "system.swagger.serverManager.testConnectionByParams" })
  testConnectionByParams(
    @Body("host") host: string,
    @Body("port", ParseIntPipe) port: number,
  ) {
    if (!host || !port) {
      throw new BadRequestException("请输入主机IP和端口号");
    }
    return this.service.testConnectionByParams(host, port);
  }

  @Get(":id")
  @RequirePermissions("monitor:server:list")
  @ApiOperation({ summary: "system.swagger.serverManager.findOne" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @RequirePermissions("monitor:server:add")
  @ApiOperation({ summary: "system.swagger.serverManager.create" })
  create(@Body() dto: CreateServerDto) {
    return this.service.create(dto);
  }

  // 更新路由 (支持通过 Body ID 或 param :id，这里支持 PUT 统一传入 body)
  @Put()
  @RequirePermissions("monitor:server:edit")
  @ApiOperation({ summary: "system.swagger.serverManager.updateByBody" })
  updateByBody(@Body("id", ParseIntPipe) id: number, @Body() dto: UpdateServerDto) {
    return this.service.update(id, dto);
  }

  @Put(":id")
  @RequirePermissions("monitor:server:edit")
  @ApiOperation({ summary: "system.swagger.serverManager.update" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateServerDto,
  ) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("monitor:server:delete")
  @ApiOperation({ summary: "system.swagger.serverManager.remove" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Post("test/:id")
  @RequirePermissions("monitor:server:edit")
  @ApiOperation({ summary: "system.swagger.serverManager.testConnection" })
  testConnection(@Param("id", ParseIntPipe) id: number) {
    return this.service.testConnection(id);
  }
}
