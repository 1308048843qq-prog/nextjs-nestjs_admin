import { Module } from "@nestjs/common";
import { UserController } from "./user.controller";
import { UserService } from "./user.service";
import { ProfileController } from "./profile.controller";
import { ProfileService } from "./profile.service";
import { AuthModule } from "../../auth/auth.module";

@Module({
  imports: [AuthModule],
  // ProfileController 必须先于 UserController 注册，
  // 否则 PUT /sys/user/profile 会被 UserController 的 @Put(":id") 抢先匹配。
  controllers: [ProfileController, UserController],
  providers: [UserService, ProfileService],
  exports: [UserService],
})
export class SysUserModule {}
