import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { SysNoticeModule } from "../sys/notice/notice.module";
import { ProjectController } from "./project.controller";
import { ProjectGroupController } from "./group.controller";
import { ProjectMemberController } from "./member.controller";
import { ProjectStageController } from "./stage.controller";
import { ProjectTaskController } from "./task.controller";
import { ProjectCommentController } from "./comment.controller";
import { ProjectAttachmentController } from "./attachment.controller";
import { ProjectReminderController } from "./reminder.controller";
import { ProjectRiskController } from "./risk.controller";
import { ProjectIssueController } from "./issue.controller";
import { ProjectChangeController } from "./change.controller";
import { ProjectApprovalController } from "./approval.controller";
import { ProjectAcceptanceController } from "./acceptance.controller";
import { ProjectTimelogController } from "./timelog.controller";
import { ProjectResourceController } from "./resource.controller";
import { ProjectBudgetController } from "./budget.controller";
import { ProjectCostController } from "./cost.controller";
import { ProjectAnalyticsController } from "./analytics.controller";
import { ProjectService } from "./project.service";
import { ProjectGroupService } from "./group.service";
import { ProjectMemberService } from "./member.service";
import { ProjectStageService } from "./stage.service";
import { ProjectTaskService } from "./task.service";
import { ProjectActivityService } from "./activity.service";
import { ProjectCommentService } from "./comment.service";
import { ProjectAttachmentService } from "./attachment.service";
import { ProjectReminderService } from "./reminder.service";
import { ProjectReminderConsumer } from "./reminder.consumer";
import { ProjectRiskService } from "./risk.service";
import { ProjectIssueService } from "./issue.service";
import { ProjectChangeService } from "./change.service";
import { ProjectApprovalService } from "./approval.service";
import { ProjectAcceptanceService } from "./acceptance.service";
import { ProjectTimelogService } from "./timelog.service";
import { ProjectResourceService } from "./resource.service";
import { ProjectBudgetService } from "./budget.service";
import { ProjectCostService } from "./cost.service";
import { ProjectAnalyticsService } from "./analytics.service";

@Module({
  imports: [
    SysNoticeModule,
    BullModule.registerQueue({ name: "project_reminder" }),
  ],
  controllers: [
    ProjectController,
    ProjectGroupController,
    ProjectMemberController,
    ProjectStageController,
    ProjectTaskController,
    ProjectCommentController,
    ProjectAttachmentController,
    ProjectReminderController,
    ProjectRiskController,
    ProjectIssueController,
    ProjectChangeController,
    ProjectApprovalController,
    ProjectAcceptanceController,
    ProjectTimelogController,
    ProjectResourceController,
    ProjectBudgetController,
    ProjectCostController,
    ProjectAnalyticsController,
  ],
  providers: [
    ProjectService,
    ProjectGroupService,
    ProjectMemberService,
    ProjectStageService,
    ProjectTaskService,
    ProjectActivityService,
    ProjectCommentService,
    ProjectAttachmentService,
    ProjectReminderService,
    ProjectReminderConsumer,
    ProjectRiskService,
    ProjectIssueService,
    ProjectChangeService,
    ProjectApprovalService,
    ProjectAcceptanceService,
    ProjectTimelogService,
    ProjectResourceService,
    ProjectBudgetService,
    ProjectCostService,
    ProjectAnalyticsService,
  ],
  exports: [ProjectService],
})
export class ProjectModule {}
