import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { SysNoticeModule } from "../sys/notice/notice.module";
import { ProjectController } from "./project.controller";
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
import { ProjectService } from "./project.service";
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

@Module({
  imports: [
    SysNoticeModule,
    BullModule.registerQueue({ name: "project_reminder" }),
  ],
  controllers: [
    ProjectController,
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
  ],
  providers: [
    ProjectService,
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
  ],
  exports: [ProjectService],
})
export class ProjectModule {}
