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
import { FileGroupService } from "./file-group.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/file-group")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/file-group")
export class FileGroupController {
  constructor(private readonly service: FileGroupService) {}

  @Post()
  @RequirePermissions("sys:fileGroup:add")
  @ApiOperation({ summary: "system.swagger.fileGroup.create" })
  create(@Body() dto: any) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions("sys:fileGroup:list")
  @ApiOperation({ summary: "system.swagger.fileGroup.findAll" })
  findAll(@Query("name") name?: string) {
    return this.service.findAll({ name });
  }

  @Get(":id")
  @RequirePermissions("sys:fileGroup:query")
  @ApiOperation({ summary: "system.swagger.fileGroup.findOne" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Put(":id")
  @RequirePermissions("sys:fileGroup:edit")
  @ApiOperation({ summary: "system.swagger.fileGroup.update" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: any) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:fileGroup:remove")
  @ApiOperation({ summary: "system.swagger.fileGroup.remove" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
