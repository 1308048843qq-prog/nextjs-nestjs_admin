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
import { FileConfigService } from "./file-config.service";
import { StorageService } from "../../storage/storage.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/file-config")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/file-config")
export class FileConfigController {
  constructor(
    private readonly service: FileConfigService,
    private readonly storageService: StorageService,
  ) {}

  @Post()
  @RequirePermissions("sys:fileConfig:add")
  @ApiOperation({ summary: "system.swagger.fileConfig.create" })
  async create(@Body() dto: any) {
    const result = await this.service.create(dto);
    if (dto.master === 1) await this.storageService.reload();
    return result;
  }

  @Get()
  @RequirePermissions("sys:fileConfig:list")
  @ApiOperation({ summary: "system.swagger.fileConfig.findAll" })
  findAll(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("name") name?: string,
    @Query("storageType") storageType?: string,
    @Query("status") status?: string,
  ) {
    const p = Number(page) || 1;
    const ps = Number(pageSize) || 10;
    const s = status !== undefined && status !== "" ? Number(status) : undefined;
    return this.service.findAll({ page: p, pageSize: ps, name, storageType, status: s });
  }

  @Get(":id")
  @RequirePermissions("sys:fileConfig:query")
  @ApiOperation({ summary: "system.swagger.fileConfig.findOne" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Put(":id")
  @RequirePermissions("sys:fileConfig:edit")
  @ApiOperation({ summary: "system.swagger.fileConfig.update" })
  async update(@Param("id", ParseIntPipe) id: number, @Body() dto: any) {
    const result = await this.service.update(id, dto);
    if (dto.master === 1) await this.storageService.reload();
    return result;
  }

  @Delete(":id")
  @RequirePermissions("sys:fileConfig:remove")
  @ApiOperation({ summary: "system.swagger.fileConfig.remove" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Put(":id/status")
  @RequirePermissions("sys:fileConfig:edit")
  @ApiOperation({ summary: "system.swagger.fileConfig.changeStatus" })
  changeStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body("status", ParseIntPipe) status: number,
  ) {
    return this.service.changeStatus(id, status);
  }

  @Put(":id/master")
  @RequirePermissions("sys:fileConfig:edit")
  @ApiOperation({ summary: "system.swagger.fileConfig.setMaster" })
  async setMaster(@Param("id", ParseIntPipe) id: number) {
    const result = await this.service.setMaster(id);
    await this.storageService.reload();
    return result;
  }
}
