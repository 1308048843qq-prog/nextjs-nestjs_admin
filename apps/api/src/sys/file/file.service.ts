import { Injectable, BadRequestException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { StorageService, type MulterFile } from "../../storage/storage.service";
import { RequestContext } from "../../common/context/request-context";
import { extname } from "node:path";
import { BaseCrudService } from "../../common/services/base-crud.service";

@Injectable()
export class FileService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.sysFile;
  }

  protected readonly notFoundMessage = "文件不存在";

  async upload(file: MulterFile, groupId?: number) {
    const uploadResult = await this.storage.uploadFile(file, "uploads");

    const ctx = RequestContext.get();
    const ext = extname(file.originalname || "").toLowerCase();
    const data = {
      originalName: file.originalname,
      fileName: uploadResult.key.split("/").pop() || file.originalname,
      filePath: uploadResult.key,
      url: uploadResult.url,
      fileSize: BigInt(file.buffer.length),
      fileType: file.mimetype,
      fileSuffix: ext,
      storageType: "s3",
      bucketName: process.env.S3_BUCKET || "nextjs-admin",
      groupId: groupId || null,
      // SysFile.createBy 为 String 列(不由拦截器数值注入)，此处显式写入当前用户 id
      createBy: ctx && ctx.userId ? String(ctx.userId) : undefined,
      // tenantId 由 Prisma 拦截器按当前租户自动注入
    };

    const created = await this.prisma.sysFile.create({
      data,
    });

    return {
      ...created,
      fileSize: created.fileSize.toString(),
    };
  }

  async findAll(query: { page?: number; pageSize?: number; originalName?: string; fileType?: string; groupId?: number }) {
    const where: any = {};
    if (query?.originalName) {
      where.originalName = { contains: query.originalName };
    }
    if (query?.fileType) {
      if (query.fileType === "image") {
        where.fileType = { contains: "image" };
      } else if (query.fileType === "video") {
        where.fileType = { contains: "video" };
      } else if (query.fileType === "audio") {
        where.fileType = { contains: "audio" };
      } else if (query.fileType === "document") {
        where.OR = [
          { fileType: { contains: "pdf" } },
          { fileType: { contains: "text" } },
          { fileType: { contains: "document" } },
          { fileType: { contains: "sheet" } },
          { fileSuffix: { in: [".pdf", ".txt", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".md"] } }
        ];
      } else if (query.fileType === "archive") {
        where.OR = [
          { fileType: { contains: "zip" } },
          { fileType: { contains: "rar" } },
          { fileType: { contains: "tar" } },
          { fileType: { contains: "7z" } },
          { fileSuffix: { in: [".zip", ".rar", ".tar", ".gz", ".7z"] } }
        ];
      } else {
        where.fileType = { contains: query.fileType };
      }
    }
    if (query?.groupId !== undefined) {
      where.groupId = query.groupId;
    }

    const res = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: { createdAt: "desc" },
    });

    const formattedList = res.items.map((item) => ({
      ...item,
      fileSize: item.fileSize.toString(),
    }));

    return {
      ...res,
      items: formattedList,
    };
  }

  async findOne(id: number) {
    return this.findOneOrThrow(id);
  }

  // 获取文件下载地址（预签名 URL 或公开 URL）
  async getDownloadUrl(id: number) {
    const file = await this.findOne(id);
    // 公开读取时直接返回 url；否则生成预签名 URL
    const publicRead = (process.env.S3_PUBLIC_READ ?? "true") !== "false";
    if (publicRead && file.url) {
      return { url: file.url, fileName: file.originalName || file.fileName };
    }
    const url = await this.storage.getPresignedUrl(file.filePath, 3600);
    return { url, fileName: file.originalName || file.fileName };
  }

  // 获取文件预览地址（与下载相同，但浏览器内联展示）
  async getPreviewUrl(id: number) {
    const file = await this.findOne(id);
    const publicRead = (process.env.S3_PUBLIC_READ ?? "true") !== "false";
    if (publicRead && file.url) {
      return { url: file.url, fileType: file.fileType };
    }
    const url = await this.storage.getPresignedUrl(file.filePath, 3600);
    return { url, fileType: file.fileType };
  }

  async remove(id: number) {
    const file = await this.findOne(id);

    try {
      await this.storage.delete(file.filePath);
    } catch (e) {
      // ignore
    }

    const deleted = await this.prisma.sysFile.delete({
      where: { id },
    });

    // 序列化 BigInt fileSize，避免响应阶段 JSON 报错并与列表/上传返回保持一致
    return {
      ...deleted,
      fileSize: deleted.fileSize.toString(),
    };
  }

  // 批量移动文件到指定分组
  async moveFiles(fileIds: number[], groupId: number | null) {
    if (groupId !== null && groupId !== 0) {
      const group = await this.prisma.sysFileGroup.findUnique({ where: { id: groupId } });
      if (!group) throw new NotFoundException("文件分组不存在");
    }

    return this.prisma.sysFile.updateMany({
      where: { id: { in: fileIds } },
      data: { groupId: groupId === 0 ? null : groupId },
    });
  }

  // 重命名文件
  async renameFile(id: number, originalName: string) {
    await this.findOne(id);
    return this.prisma.sysFile.update({
      where: { id },
      data: { originalName },
    });
  }

  // 获取文本文件内容
  async getFileTextContent(id: number): Promise<string> {
    const file = await this.findOne(id);
    try {
      const buffer = await this.storage.getObjectBuffer(file.filePath);
      return buffer.toString("utf8");
    } catch (e: any) {
      throw new BadRequestException(`无法读取文件内容: ${e.message}`);
    }
  }
}
