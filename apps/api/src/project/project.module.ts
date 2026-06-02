import { Module } from "@nestjs/common";
import { SysNoticeModule } from "../sys/notice/notice.module";
import { ProjectController } from "./project.controller";
import { ProjectMemberController } from "./member.controller";
import { ProjectStageController } from "./stage.controller";
import { ProjectTaskController } from "./task.controller";
import { ProjectService } from "./project.service";
import { ProjectMemberService } from "./member.service";
import { ProjectStageService } from "./stage.service";
import { ProjectTaskService } from "./task.service";
import { ProjectActivityService } from "./activity.service";

@Module({
  imports: [SysNoticeModule],
  controllers: [
    ProjectController,
    ProjectMemberController,
    ProjectStageController,
    ProjectTaskController,
  ],
  providers: [
    ProjectService,
    ProjectMemberService,
    ProjectStageService,
    ProjectTaskService,
    ProjectActivityService,
  ],
  exports: [ProjectService],
})
export class ProjectModule {}
