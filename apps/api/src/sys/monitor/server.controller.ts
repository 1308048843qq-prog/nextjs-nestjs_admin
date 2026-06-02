import { Controller, Get, UseGuards } from "@nestjs/common";
import { ServerService } from "./server.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/monitor/server")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/monitor/server")
export class ServerController {
  constructor(private serverService: ServerService) {}

  @Get()
  @RequirePermissions("monitor:server:list")
  @ApiOperation({ summary: "system.swagger.server.getInfo" })
  getInfo() {
    return this.serverService.getInfo();
  }
}
