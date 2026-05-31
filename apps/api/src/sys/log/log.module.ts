import { Module, Global } from "@nestjs/common";
import { OperLogService } from "./operlog.service";
import { LoginLogService } from "./loginlog.service";
import { LogController } from "./log.controller";

@Global() // 使用全局装饰器，方便在其他模块（如拦截器、Auth模块）中直接注入使用
@Module({
  controllers: [LogController],
  providers: [OperLogService, LoginLogService],
  exports: [OperLogService, LoginLogService],
})
export class LogModule {}
