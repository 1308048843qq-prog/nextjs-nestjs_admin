import { Controller, Get, Query, ParseIntPipe, UseGuards } from "@nestjs/common";
import { ProjectDerivedService } from "./derived.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

/**
 * 资源 / 人员负载控制器：全部为只读派生分析，不接受手工录入。
 * 资源利用率与人员负载由任务分配与工时填报实时推算。
 */
@ApiTags("project/resource")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/resource")
export class ProjectResourceController {
  constructor(private readonly derived: ProjectDerivedService) {}

  @Get("load")
  @RequirePermissions("project:resource:list")
  @ApiOperation({ summary: "人员负载分析（跨项目按人聚合 进行中/待办任务，派生）" })
  load() {
    return this.derived.personnelLoad();
  }

  @Get("utilization")
  @RequirePermissions("project:resource:list")
  @ApiOperation({ summary: "项目资源利用率（成员任务量 + 工时 + 折算人力成本，派生）" })
  utilization(@Query("projectId", ParseIntPipe) projectId: number) {
    return this.derived.resourceUtilization(projectId);
  }
}
