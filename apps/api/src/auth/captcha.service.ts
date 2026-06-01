import { Injectable } from "@nestjs/common";
import { RedisService } from "../redis/redis.service";
import { randomInt } from "node:crypto";
import * as svgCaptcha from "svg-captcha";

/** 验证码结果：图片 SVG + 验证码 key */
export interface CaptchaResult {
  key: string;
  svg: string;
}

@Injectable()
export class CaptchaService {
  constructor(private redis: RedisService) {}

  /** 生成图形验证码（svg-captcha 引擎，支持扭曲/噪点/干扰线） */
  async generate(): Promise<CaptchaResult> {
    const isMath = randomInt(0, 2) === 0; // 50% 概率数学运算

    const captcha = isMath
      ? svgCaptcha.createMathExpr({
          mathMin: 1,
          mathMax: 50,
          mathOperator: "+-",
          size: 6,
          ignoreChars: "0oOiIlL1",
          noise: randomInt(3, 6),
          color: true,
          background: "#f0f0f0",
          width: 150,
          height: 50,
        })
      : svgCaptcha.create({
          size: 4,
          ignoreChars: "0oOiIlL1",
          noise: randomInt(3, 6),
          color: true,
          background: "#f0f0f0",
          width: 150,
          height: 50,
        });

    const key = `captcha:${randomInt(100000, 999999)}:${Date.now()}`;

    // 存入 Redis，5 分钟过期
    await this.redis.set(key, captcha.text.toLowerCase(), 300);

    return { key, svg: captcha.data };
  }

  /** 校验验证码（不区分大小写） */
  async verify(key: string, code: string): Promise<boolean> {
    const expected = await this.redis.get(key);
    if (!expected) return false;
    await this.redis.del(key); // 一次性使用
    return String(code).toLowerCase() === String(expected).toLowerCase();
  }

  /** 生成滑块验证参数与 Key，并存入 Redis */
  async generateSlider(): Promise<{ key: string; xTarget: number; yTarget: number }> {
    const xTarget = randomInt(30, 80);
    const yTarget = randomInt(15, 65);
    const key = `captcha:slider:${randomInt(100000, 999999)}:${Date.now()}`;

    // 存入 Redis，5 分钟有效，待验证状态
    await this.redis.set(
      key,
      JSON.stringify({ status: "pending", xTarget, yTarget }),
      300,
    );

    return { key, xTarget, yTarget };
  }

  /** 前端滑动完成后异步核查并升级 Redis 中的状态 */
  async verifySlider(key: string, xPercent: number): Promise<boolean> {
    const cached = await this.redis.get(key);
    if (!cached) return false;

    try {
      const data = JSON.parse(cached) as {
        status: string;
        xTarget: number;
        yTarget: number;
      };
      if (data.status !== "pending") return false;

      // 误差限制在 5% 以内
      const isMatch = Math.abs(Number(xPercent) - data.xTarget) <= 5;
      if (isMatch) {
        // 状态更新为已验证，2分钟内登录有效
        await this.redis.set(key, "verified", 120);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }
}
