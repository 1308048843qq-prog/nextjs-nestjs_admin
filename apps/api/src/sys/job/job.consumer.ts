import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { PrismaService } from "../../prisma/prisma.service";
import { SampleTasks } from "./sample.tasks";
import { RequestContext } from "../../common/context/request-context";

@Processor("sys_job")
@Injectable()
export class JobConsumer extends WorkerHost {
  private readonly logger = new Logger("JobConsumer");

  constructor(
    private readonly prisma: PrismaService,
    private readonly sampleTasks: SampleTasks,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const { jobId, invokeTarget } = job.data;

    // 拉取数据库最新记录以防配置脏数据
    const sysJob = await this.prisma.sysJob.findUnique({
      where: { id: jobId },
    });

    if (!sysJob) {
      this.logger.warn(`Job with ID ${jobId} not found in database. Skipping.`);
      return;
    }

    // 非一次性任务，如果是禁用状态则不执行
    if (sysJob.status !== 1 && !job.name.includes("once")) {
      this.logger.log(`Job [${sysJob.jobName}] is disabled. Skipping execution.`);
      return;
    }

    const mockContext = {
      userId: sysJob.createBy || 0,
      deptId: 0,
      tenantId: sysJob.tenantId ?? 0,
      dataScope: 1,
      authorizedDeptIds: [],
      isSuperAdmin: false,
    };

    return await RequestContext.run(mockContext, async () => {
      const startTime = new Date();
      let status = 0; // 0-正常 1-失败
      let jobMessage = "Success";
      let exceptionInfo = null;

      try {
        this.logger.log(`Job [${sysJob.jobName}] (id: ${sysJob.id}) started via BullMQ.`);
        const result = await this.invoke(invokeTarget);
        jobMessage = `Executed successfully. Result: ${result}`;
      } catch (err: any) {
        status = 1;
        jobMessage = "Execution failed";
        exceptionInfo = err.stack || err.message || err.toString();
        this.logger.error(`Job [${sysJob.jobName}] failed:`, exceptionInfo);
      } finally {
        const stopTime = new Date();
        // 记录任务日志到数据库
        await this.prisma.sysJobLog.create({
          data: {
            jobName: sysJob.jobName,
            jobGroup: sysJob.jobGroup,
            invokeTarget: sysJob.invokeTarget,
            jobMessage,
            status,
            exceptionInfo,
            startTime,
            stopTime,
          },
        });
        this.logger.log(`Job [${sysJob.jobName}] completed. Cost: ${stopTime.getTime() - startTime.getTime()}ms`);
      }
    });
  }

  // 任务反射映射执行
  private async invoke(target: string): Promise<any> {
    const match = target.trim().match(/^([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)(?:\((.*)\))?$/);
    if (!match) {
      throw new Error(`Invalid invoke target format. Expected 'class.method(args)'. Got: '${target}'`);
    }

    const [, className, methodName, argsStr] = match;

    if (className !== "sampleTask") {
      throw new Error(`Target class '${className}' not found or not allowed.`);
    }

    const method = (this.sampleTasks as any)[methodName];
    if (!method || typeof method !== "function") {
      throw new Error(`Method '${methodName}' not found in class '${className}'.`);
    }

    let arg = undefined;
    if (argsStr) {
      arg = argsStr.replace(/^['"]|['"]$/g, "");
    }

    if (arg !== undefined) {
      return await method.call(this.sampleTasks, arg);
    } else {
      return await method.call(this.sampleTasks);
    }
  }
}
