import { Controller, Post, UseGuards } from "@nestjs/common";
import { ProjectReminderService } from "./reminder.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/reminder")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/reminder")
export class ProjectReminderController {
  constructor(private readonly reminderService: ProjectReminderService) {}

  @Post("run")
  @RequirePermissions("project:reminder:run")
  @ApiOperation({ summary: "手动触发一次到期/延期提醒扫描" })
  run() {
    return this.reminderService.scanAndNotify();
  }
}
