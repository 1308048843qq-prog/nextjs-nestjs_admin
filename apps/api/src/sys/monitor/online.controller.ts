import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import { SessionService } from "./session.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/monitor/online")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/monitor/online")
export class OnlineController {
  constructor(private sessionService: SessionService) {}

  @Get()
  @RequirePermissions("monitor:online:list")
  @ApiOperation({ summary: "system.swagger.online.list" })
  list(
    @Query("username") username?: string,
    @Query("ipaddr") ipaddr?: string,
  ) {
    return this.sessionService.list({ username, ipaddr });
  }

  @Delete(":jti")
  @RequirePermissions("monitor:online:forceLogout")
  @ApiOperation({ summary: "system.swagger.online.remove" })
  remove(@Param("jti") jti: string) {
    return this.sessionService.remove(jti);
  }
}
