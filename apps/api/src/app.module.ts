import { Module } from "@nestjs/common";
import { ConfigModule as NestConfigModule } from "@nestjs/config";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { BullModule } from "@nestjs/bullmq";
import { HealthController } from "./health/health.controller";
import { HealthService } from "./health/health.service";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { SysMenuModule } from "./sys/menu/menu.module";
import { SysRoleModule } from "./sys/role/role.module";
import { SysUserModule } from "./sys/user/user.module";
import { DeptModule } from "./sys/dept/dept.module";
import { PostModule } from "./sys/post/post.module";
import { DictModule } from "./sys/dict/dict.module";
import { ConfigModule } from "./sys/config/config.module";
import { EmailModule } from "./sys/email/email.module";
import { SmsModule } from "./sys/sms/sms.module";
import { PushModule } from "./sys/push/push.module";
import { PaymentModule } from "./sys/payment/payment.module";
import { WechatModule } from "./sys/wechat/wechat.module";
import { LogModule } from "./sys/log/log.module";
import { JobModule } from "./sys/job/job.module";
import { MonitorModule } from "./sys/monitor/monitor.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { RedisModule } from "./redis/redis.module";
import { StorageModule } from "./storage/storage.module";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";
import { RequestContextInterceptor } from "./common/interceptors/request-context.interceptor";
import { ApiAccessLogInterceptor } from "./common/interceptors/api-access-log.interceptor";
import { EncryptResponseInterceptor } from "./common/interceptors/encrypt-response.interceptor";
import { SysTenantModule } from "./sys/tenant/tenant.module";
import { SysFileModule } from "./sys/file/file.module";
import { SysNoticeModule } from "./sys/notice/notice.module";
import { ChatModule } from "./sys/chat/chat.module";

@Module({
  imports: [
    NestConfigModule.forRoot({ isGlobal: true }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379,
        username: process.env.REDIS_USERNAME || undefined,
        password: process.env.REDIS_PASSWORD || undefined,
        maxRetriesPerRequest: null,
      },
    }),
    PrismaModule,
    RedisModule,
    StorageModule,
    AuthModule,
    SysMenuModule,
    SysRoleModule,
    SysUserModule,
    SysTenantModule,
    SysFileModule,
    SysNoticeModule,
    DeptModule,
    PostModule,
    DictModule,
    ConfigModule,
    EmailModule,
    SmsModule,
    PushModule,
    PaymentModule,
    WechatModule,
    LogModule,
    JobModule,
    MonitorModule,
    DashboardModule,
    ChatModule,
    ScheduleModule.forRoot(),
  ],
  controllers: [HealthController],
  providers: [
    HealthService,
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestContextInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ApiAccessLogInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: EncryptResponseInterceptor,
    },
  ],
})
export class AppModule {}
