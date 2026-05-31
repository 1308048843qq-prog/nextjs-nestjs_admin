import { Module } from "@nestjs/common";
import { DictTypeService } from "./dict-type.service";
import { DictTypeController } from "./dict-type.controller";
import { DictDataService } from "./dict-data.service";
import { DictDataController } from "./dict-data.controller";

@Module({
  controllers: [DictTypeController, DictDataController],
  providers: [DictTypeService, DictDataService],
  exports: [DictTypeService, DictDataService],
})
export class DictModule {}
