import { Module } from "@nestjs/common";
import { FileService } from "./file.service";
import { FileController } from "./file.controller";
import { FileGroupService } from "./file-group.service";
import { FileGroupController } from "./file-group.controller";
import { FileConfigService } from "./file-config.service";
import { FileConfigController } from "./file-config.controller";
import { StorageModule } from "../../storage/storage.module";

@Module({
  imports: [StorageModule],
  controllers: [FileController, FileGroupController, FileConfigController],
  providers: [FileService, FileGroupService, FileConfigService],
  exports: [FileService],
})
export class SysFileModule {}
