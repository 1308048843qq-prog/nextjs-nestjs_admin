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
import { ProjectService } from "./project.service";
import { ProjectMemberService } from "./member.service";
import { ProjectStageService } from "./stage.service";
import { ProjectTaskService } from "./task.service";
import { ProjectActivityService } from "./activity.service";
import { ProjectCommentService } from "./comment.service";
import { ProjectAttachmentService } from "./attachment.service";
import { ProjectReminderService } from "./reminder.service";
import { ProjectReminderConsumer } from "./reminder.consumer";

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
  ],
  exports: [ProjectService],
})
export class ProjectModule {}
