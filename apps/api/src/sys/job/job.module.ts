import { Module } from "@nestjs/common";
import { JobService } from "./job.service";
import { JobController } from "./job.controller";
import { SampleTasks } from "./sample.tasks";
import { BullModule } from "@nestjs/bullmq";
import { JobConsumer } from "./job.consumer";

@Module({
  imports: [
    BullModule.registerQueue({
      name: "sys_job",
    }),
  ],
  controllers: [JobController],
  providers: [JobService, SampleTasks, JobConsumer],
  exports: [JobService],
})
export class JobModule {}
