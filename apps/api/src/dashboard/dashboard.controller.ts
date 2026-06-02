import { Controller, Get, UseGuards } from "@nestjs/common";
import { DashboardService } from "./dashboard.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("dashboard")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("dashboard")
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get("stats")
  @ApiOperation({ summary: "system.swagger.dashboard.stats" })
  getStats() {
    return this.dashboardService.getStats();
  }

  @Get("changelog")
  @ApiOperation({ summary: "system.swagger.dashboard.changelog" })
  getChangelog() {
    return this.dashboardService.getChangelog();
  }
}
