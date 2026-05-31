import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { JobService } from "./job.service";
import { CreateJobDto } from "./dto/create-job.dto";
import { UpdateJobDto } from "./dto/update-job.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";

@ApiTags("sys/job")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/job")
export class JobController {
  constructor(private jobService: JobService) {}

  @Get()
  @RequirePermissions("monitor:job:list")
  @ApiOperation({ summary: "List all scheduled jobs" })
  @ApiQuery({ name: "name", required: false, type: String })
  @ApiQuery({ name: "jobGroup", required: false, type: String })
  @ApiQuery({ name: "status", required: false, type: Number })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "pageSize", required: false, type: Number })
  findAll(
    @Query("name") name?: string,
    @Query("jobGroup") jobGroup?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const statusNum = status !== undefined && status !== "" ? parseInt(status, 10) : undefined;
    return this.jobService.findAll({
      name,
      jobGroup,
      status: statusNum,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    });
  }

  // ================= 定时任务统计 =================

  @Get("stats")
  @RequirePermissions("monitor:job:list")
  @ApiOperation({ summary: "Get job execution statistics" })
  getStats() {
    return this.jobService.getStats();
  }

  // ================= 定时任务日志 =================

  @Get("log")
  @RequirePermissions("monitor:job:list")
  @ApiOperation({ summary: "List scheduled job execution logs" })
  @ApiQuery({ name: "jobName", required: false, type: String })
  @ApiQuery({ name: "status", required: false, type: Number })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "pageSize", required: false, type: Number })
  findJobLogs(
    @Query("jobName") jobName?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const statusNum = status !== undefined ? parseInt(status, 10) : undefined;
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 10;
    return this.jobService.findJobLogs(jobName, statusNum, pageNum, pageSizeNum);
  }

  @Delete("log/clean")
  @RequirePermissions("monitor:job:delete")
  @ApiOperation({ summary: "Clean all job logs" })
  cleanJobLogs() {
    return this.jobService.cleanJobLogs();
  }

  @Delete("log/:id")
  @RequirePermissions("monitor:job:delete")
  @ApiOperation({ summary: "Delete job log by ID" })
  removeJobLog(@Param("id", ParseIntPipe) id: number) {
    return this.jobService.removeJobLog(id);
  }

  // ================= 定时任务 CRUD =================

  @Get(":id")
  @RequirePermissions("monitor:job:list")
  @ApiOperation({ summary: "Get job by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.jobService.findOne(id);
  }

  @Post()
  @RequirePermissions("monitor:job:add")
  @ApiOperation({ summary: "Create scheduled job" })
  create(@Body() dto: CreateJobDto) {
    return this.jobService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("monitor:job:edit")
  @ApiOperation({ summary: "Update scheduled job" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("monitor:job:delete")
  @ApiOperation({ summary: "Delete scheduled job" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.jobService.remove(id);
  }

  @Put(":id/status")
  @RequirePermissions("monitor:job:edit")
  @ApiOperation({ summary: "Change job running status" })
  changeStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: { status: number },
  ) {
    return this.jobService.changeStatus(id, body.status);
  }

  @Post(":id/run")
  @RequirePermissions("monitor:job:edit")
  @ApiOperation({ summary: "Run job once immediately" })
  runOnce(@Param("id", ParseIntPipe) id: number) {
    return this.jobService.runOnce(id);
  }
}
