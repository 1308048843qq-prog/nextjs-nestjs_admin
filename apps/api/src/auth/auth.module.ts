import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AuthController } from "./auth.controller";
import { CryptoController } from "./crypto.controller";
import { AuthService } from "./auth.service";
import { CryptoService } from "./crypto.service";
import { JwtStrategy } from "./strategies/jwt.strategy";
import { CaptchaService } from "./captcha.service";
import { PasswordStrategy } from "./strategies/password.strategy";
import { SmsStrategy } from "./strategies/sms.strategy";
import { LoginAttemptService } from "./login-attempt.service";
import { PasswordHelperService } from "./password-helper.service";
import { EmailModule } from "../sys/email/email.module";
import { SmsModule } from "../sys/sms/sms.module";
import { SysMenuModule } from "../sys/menu/menu.module";

@Module({
  imports: [
    EmailModule,
    SmsModule,
    SysMenuModule,
    PassportModule.register({ defaultStrategy: "jwt" }),
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: {
          expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as any,
        },
      }),
    }),
  ],
  controllers: [AuthController, CryptoController],
  providers: [
    AuthService,
    CryptoService,
    JwtStrategy,
    CaptchaService,
    PasswordStrategy,
    SmsStrategy,
    LoginAttemptService,
    PasswordHelperService,
  ],
  exports: [AuthService, JwtModule, CryptoService, PasswordHelperService],
})
export class AuthModule {}
