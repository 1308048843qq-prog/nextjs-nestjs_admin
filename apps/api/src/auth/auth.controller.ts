import { Controller, Post, Get, Body, UseGuards, Ip, Headers } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { SmsCodeDto } from "./dto/sms-code.dto";
import { EmailCodeDto } from "./dto/email-code.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { CaptchaService } from "./captcha.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

import { SliderVerifyDto } from "./dto/slider-verify.dto";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    private authService: AuthService,
    private captchaService: CaptchaService,
  ) {}

  @Post("login")
  @ApiOperation({ summary: "用户登录（支持密码/短信验证码）" })
  async login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers("user-agent") ua?: string,
  ) {
    const loginType = dto.loginType || "password";
    const params: Record<string, any> = {};

    if (loginType === "password") {
      params.username = dto.username;
      params.password = dto.password;
      params.captchaKey = dto.captchaKey;
      params.captchaCode = dto.captchaCode;
    } else if (loginType === "sms") {
      params.phone = dto.phone;
      params.smsCode = dto.smsCode;
    }

    return this.authService.login(
      loginType,
      params,
      ip,
      ua,
      dto.tenantCode,
      dto.rememberMe,
    );
  }

  @Get("info")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "获取当前用户信息（含菜单/权限）" })
  async getInfo(@CurrentUser("id") userId: number) {
    return this.authService.getUserInfo(userId);
  }

  @Post("logout")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "用户登出" })
  async logout(@CurrentUser("jti") jti?: string) {
    return this.authService.logout(jti);
  }

  @Get("captcha")
  @ApiOperation({ summary: "获取图形验证码" })
  async captcha() {
    return this.captchaService.generate();
  }

  @Get("slider")
  @ApiOperation({ summary: "初始化滑块拼图验证码参数" })
  async getSlider() {
    return this.captchaService.generateSlider();
  }

  @Post("slider/verify")
  @ApiOperation({ summary: "验证滑块滑动轨迹与百分比结果" })
  async verifySlider(@Body() dto: SliderVerifyDto) {
    const success = await this.captchaService.verifySlider(dto.captchaKey, dto.xPercent);
    return { success, message: success ? "校验通过" : "校验失败" };
  }

  @Post("sms-code")
  @ApiOperation({ summary: "发送短信验证码" })
  async sendSmsCode(@Body() dto: SmsCodeDto) {
    return this.authService.sendSmsCode(dto.phone, dto.scene);
  }

  @Post("email-code")
  @ApiOperation({ summary: "发送邮箱验证码（注册校验/重置密码）" })
  async sendEmailCode(@Body() dto: EmailCodeDto) {
    return this.authService.sendEmailCode(dto.email, dto.scene);
  }

  @Post("reset-password")
  @ApiOperation({ summary: "通过邮箱验证码重置密码" })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Post("register")
  @ApiOperation({ summary: "用户注册" })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }
}
