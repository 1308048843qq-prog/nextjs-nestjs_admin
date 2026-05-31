import { Module, Global } from "@nestjs/common";
import { SessionService } from "./session.service";
import { ServerService } from "./server.service";
import { ServerManagerService } from "./server-manager.service";
import { CacheService } from "./cache.service";
import { ApiAccessLogService } from "./api-access-log.service";
import { SshGateway } from "./ssh.gateway";
import { OnlineController } from "./online.controller";
import { ServerController } from "./server.controller";
import { ServerManagerController } from "./server-manager.controller";
import { CacheController } from "./cache.controller";
import { ApiAccessLogController } from "./api-access-log.controller";
import { AuthModule } from "../../auth/auth.module";

@Global() // 全局模块：SessionService 供 Auth / Dashboard 等模块直接注入
@Module({
  imports: [AuthModule],
  providers: [
    SessionService,
    ServerService,
    ServerManagerService,
    CacheService,
    ApiAccessLogService,
    SshGateway,
  ],
  controllers: [OnlineController, ServerController, ServerManagerController, CacheController, ApiAccessLogController],
  exports: [SessionService],
})
export class MonitorModule {}
