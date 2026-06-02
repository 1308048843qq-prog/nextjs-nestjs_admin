import { Controller, Get, Query, ParseIntPipe, UseGuards } from "@nestjs/common";
import { ProjectAnalyticsService } from "./analytics.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/analytics")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/analytics")
export class ProjectAnalyticsController {
  constructor(private readonly service: ProjectAnalyticsService) {}

  @Get("overview")
  @RequirePermissions("project:analytics:view")
  @ApiOperation({ summary: "项目总览" })
  overview() {
    return this.service.overview();
  }

  @Get("progress")
  @RequirePermissions("project:analytics:view")
  @ApiOperation({ summary: "进度分析" })
  progress() {
    return this.service.progress();
  }

  @Get("task")
  @RequirePermissions("project:analytics:view")
  @ApiOperation({ summary: "任务完成分析" })
  taskAnalysis(@Query("projectId") projectId?: string) {
    return this.service.taskAnalysis(projectId ? Number(projectId) : undefined);
  }

  @Get("timelog")
  @RequirePermissions("project:analytics:view")
  @ApiOperation({ summary: "工时投入分析" })
  timelogAnalysis(@Query("projectId") projectId?: string) {
    return this.service.timelogAnalysis(projectId ? Number(projectId) : undefined);
  }

  @Get("cost")
  @RequirePermissions("project:analytics:view")
  @ApiOperation({ summary: "成本分析" })
  costAnalysis(@Query("projectId") projectId?: string) {
    return this.service.costAnalysis(projectId ? Number(projectId) : undefined);
  }

  @Get("risk")
  @RequirePermissions("project:analytics:view")
  @ApiOperation({ summary: "风险分析" })
  riskAnalysis(@Query("projectId") projectId?: string) {
    return this.service.riskAnalysis(projectId ? Number(projectId) : undefined);
  }

  @Get("health")
  @RequirePermissions("project:analytics:view")
  @ApiOperation({ summary: "项目健康度评分" })
  health(@Query("projectId", ParseIntPipe) projectId: number) {
    return this.service.health(projectId);
  }

  @Get("cockpit")
  @RequirePermissions("project:analytics:view")
  @ApiOperation({ summary: "管理驾驶舱" })
  cockpit() {
    return this.service.cockpit();
  }
}
