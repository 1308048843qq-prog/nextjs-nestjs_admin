import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FastifyFileInterceptor } from "../common/interceptors/fastify-file.interceptor";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { StorageService, type MulterFile } from "./storage.service";

@ApiTags("storage")
@ApiBearerAuth()
@Controller("storage")
@UseGuards(JwtAuthGuard)
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post("upload")
  @ApiOperation({ summary: "上传文件" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: { file: { type: "string", format: "binary" } },
    },
  })
  @UseInterceptors(FastifyFileInterceptor("file"))
  async upload(@UploadedFile() file: MulterFile) {
    if (!file) {
      throw new BadRequestException("未检测到上传文件（字段名应为 file）");
    }
    return this.storageService.uploadFile(file, "uploads");
  }

  @Get("presign")
  @ApiOperation({ summary: "获取预签名 URL" })
  async presign(@Query("key") key: string) {
    if (!key) {
      throw new BadRequestException("缺少 key 参数");
    }
    const url = await this.storageService.getPresignedUrl(key);
    return { key, url };
  }
}
