import {
  BadRequestException,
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
  UseInterceptors,
  UploadedFile,
} from "@nestjs/common";
import { FastifyFileInterceptor } from "../../common/interceptors/fastify-file.interceptor";
import { FileService } from "./file.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from "@nestjs/swagger";
import { type MulterFile } from "../../storage/storage.service";

@ApiTags("sys/file")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/file")
export class FileController {
  constructor(private readonly service: FileService) {}

  @Post("upload")
  @RequirePermissions("sys:file:add")
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        file: { type: "string", format: "binary" },
        groupId: { type: "integer", nullable: true },
      },
    },
  })
  @UseInterceptors(FastifyFileInterceptor("file"))
  @ApiOperation({ summary: "system.swagger.file.upload" })
  async upload(
    @UploadedFile() file: MulterFile,
    @Query("groupId") groupId?: string,
  ) {
    if (!file) {
      throw new BadRequestException("未检测到上传文件（字段名应为 file）");
    }
    const gId = groupId ? Number(groupId) : undefined;
    return this.service.upload(file, gId);
  }

  @Get()
  @RequirePermissions("sys:file:list")
  @ApiOperation({ summary: "system.swagger.file.findAll" })
  findAll(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("originalName") originalName?: string,
    @Query("fileType") fileType?: string,
    @Query("groupId") groupId?: string,
  ) {
    const p = Number(page) || 1;
    const ps = Number(pageSize) || 10;
    const gId = groupId && groupId !== "" ? Number(groupId) : undefined;
    return this.service.findAll({ page: p, pageSize: ps, originalName, fileType, groupId: gId });
  }

  @Get("download/:id")
  @RequirePermissions("sys:file:list")
  @ApiOperation({ summary: "system.swagger.file.getDownloadUrl" })
  getDownloadUrl(@Param("id", ParseIntPipe) id: number) {
    return this.service.getDownloadUrl(id);
  }

  @Get("preview/:id")
  @RequirePermissions("sys:file:list")
  @ApiOperation({ summary: "system.swagger.file.getPreviewUrl" })
  getPreviewUrl(@Param("id", ParseIntPipe) id: number) {
    return this.service.getPreviewUrl(id);
  }

  @Delete(":id")
  @RequirePermissions("sys:file:remove")
  @ApiOperation({ summary: "system.swagger.file.remove" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Post("move")
  @RequirePermissions("sys:file:edit")
  @ApiOperation({ summary: "system.swagger.file.move" })
  move(
    @Body("fileIds") fileIds: number[],
    @Body("groupId") groupId: number,
  ) {
    return this.service.moveFiles(fileIds, groupId);
  }

  @Put(":id/rename")
  @RequirePermissions("sys:file:edit")
  @ApiOperation({ summary: "system.swagger.file.rename" })
  rename(
    @Param("id", ParseIntPipe) id: number,
    @Body("originalName") originalName: string,
  ) {
    return this.service.renameFile(id, originalName);
  }

  @Get("text/:id")
  @RequirePermissions("sys:file:list")
  @ApiOperation({ summary: "system.swagger.file.getFileTextContent" })
  async getFileTextContent(@Param("id", ParseIntPipe) id: number) {
    const text = await this.service.getFileTextContent(id);
    return { content: text };
  }

  @Post("upload/image")
  @RequirePermissions("sys:file:add")
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        file: { type: "string", format: "binary" },
        groupId: { type: "integer", nullable: true },
      },
    },
  })
  @UseInterceptors(FastifyFileInterceptor("file"))
  @ApiOperation({ summary: "system.swagger.file.uploadImage" })
  async uploadImage(
    @UploadedFile() file: MulterFile,
    @Query("groupId") groupId?: string,
  ) {
    if (!file) {
      throw new BadRequestException("未检测到上传图片");
    }
    const gId = groupId ? Number(groupId) : undefined;
    return this.service.upload(file, gId);
  }
}
