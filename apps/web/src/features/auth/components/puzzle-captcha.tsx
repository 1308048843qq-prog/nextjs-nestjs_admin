"use client";

import React, { useRef, useState, useCallback, useEffect } from "react";
import SliderCaptcha, { ActionType } from "rc-slider-captcha";
import { authApi } from "@/lib/api";
import { RefreshCw, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";

interface PuzzleCaptchaProps {
  onSuccess: (captchaKey: string) => void;
}

const FLUID_PALETTES = [
  ["#4f46e5", "#a855f7", "#ec4899"], // 靛蓝-紫色-粉红 (经典梦幻)
  ["#06b6d4", "#3b82f6", "#6366f1"], // 青绿-蓝色-靛蓝 (科技蔚蓝)
  ["#10b981", "#06b6d4", "#3b82f6"], // 翡翠-青绿-蓝色 (极光冰川)
  ["#f59e0b", "#ef4444", "#ec4899"], // 琥珀-红色-粉红 (晚霞熔岩)
  ["#84cc16", "#10b981", "#06b6d4"], // 柠绿-翡翠-青绿 (春意盎然)
  ["#ec4899", "#8b5cf6", "#3b82f6"], // 魅红-紫罗兰-蔚蓝 (塞博霓虹)
];

// 高清流体渐变背景（采用原生 Canvas 动态随机绘制，高档且免除大图加载失败）
const drawFluidGradient = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.clearRect(0, 0, w, h);
  
  // 随机取出一组高档配色
  const palette = FLUID_PALETTES[Math.floor(Math.random() * FLUID_PALETTES.length)];
  
  // 随机角度线性渐变
  const x1 = Math.random() * w * 0.3;
  const y1 = Math.random() * h * 0.3;
  const x2 = w - Math.random() * w * 0.3;
  const y2 = h - Math.random() * h * 0.3;
  
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, palette[0]);
  grad.addColorStop(0.5, palette[1]);
  grad.addColorStop(1, palette[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 纯随机绘制 3 - 4 个半透明梦幻彩球，层次感拉满
  const ballCount = 3 + Math.floor(Math.random() * 2);
  for (let i = 0; i < ballCount; i++) {
    const rx = Math.random() * w;
    const ry = Math.random() * h;
    const radius = 30 + Math.random() * 30;
    const opacity = 0.08 + Math.random() * 0.12;
    
    ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
    ctx.beginPath();
    ctx.arc(rx, ry, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 随机绘制 2 条梦幻交错细纹
  ctx.lineWidth = 1.5 + Math.random() * 1.5;
  for (let i = 0; i < 2; i++) {
    const opacity = 0.05 + Math.random() * 0.08;
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
    ctx.beginPath();
    ctx.moveTo(0, Math.random() * h);
    ctx.bezierCurveTo(
      w * 0.25, Math.random() * h,
      w * 0.75, Math.random() * h,
      w, Math.random() * h
    );
    ctx.stroke();
  }
};

// 画经典的凸凹拼图小耳朵路径
const drawPuzzlePath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number = 42
) => {
  const r = 8;
  ctx.beginPath();
  ctx.moveTo(x, y);
  // 上边：向外凸起
  ctx.lineTo(x + size / 2 - r, y);
  ctx.arc(x + size / 2, y, r, Math.PI, 0);
  ctx.lineTo(x + size, y);
  // 右边：向内凹陷
  ctx.lineTo(x + size, y + size / 2 - r);
  ctx.arc(x + size, y + size / 2, r, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x + size, y + size);
  // 下边：平直
  ctx.lineTo(x, y + size);
  // 左边：平直
  ctx.lineTo(x, y);
  ctx.closePath();
};

export function PuzzleCaptcha({ onSuccess }: PuzzleCaptchaProps) {
  const { t } = useTranslation();
  const [captchaKey, setCaptchaKey] = useState("");
  const [verified, setVerified] = useState(false);
  const [pyTarget, setPyTarget] = useState(50); // 保存缺口 y 轴位置百分比
  const captchaRef = useRef<ActionType>(undefined);

  const initCaptcha = useCallback(async () => {
    // 1. 从后端获取坐标目标与密钥
    const data = await authApi.slider();
    const { key, xTarget, yTarget } = data;
    setCaptchaKey(key);
    setPyTarget(yTarget);

    // 2. 创建大背景离屏 Canvas 与 60*60 拼图小块 Canvas
    const w = 280;
    const h = 150;
    const size = 42;
    const offset = 8; // 拼图小块在画布中的起始阴影/耳朵预留偏移

    const bgCanvas = document.createElement("canvas");
    bgCanvas.width = w;
    bgCanvas.height = h;
    const bgCtx = bgCanvas.getContext("2d")!;

    const puzzleCanvas = document.createElement("canvas");
    puzzleCanvas.width = 60;
    puzzleCanvas.height = 60;
    const pCtx = puzzleCanvas.getContext("2d")!;

    // 绘制随机流体渐变大背景
    drawFluidGradient(bgCtx, w, h);

    // 换算成像素坐标 (xTarget, yTarget 均为百分比)
    const px = Math.round(w * (xTarget / 100));
    const py = Math.round(h * (yTarget / 100));

    // 3. 在拼图小块画布 (60*60) 的 (offset, offset) 处裁剪出缺口里的背景图
    pCtx.save();
    drawPuzzlePath(pCtx, offset, offset, size);
    pCtx.clip();
    // 从大背景的 (px - offset, py - offset) 坐标复制大图局部到小图的 (0, 0) 起始点
    pCtx.drawImage(bgCanvas, offset - px, offset - py);
    pCtx.restore();

    // 为拼图小块添加立体高光与外框投影，极其精美饱满
    pCtx.save();
    drawPuzzlePath(pCtx, offset, offset, size);
    pCtx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    pCtx.lineWidth = 2;
    pCtx.stroke();
    pCtx.shadowColor = "rgba(0, 0, 0, 0.4)";
    pCtx.shadowBlur = 4;
    pCtx.restore();

    // 4. 在背景大画布上挖空缺口
    bgCtx.save();
    drawPuzzlePath(bgCtx, px, py, size);
    bgCtx.globalCompositeOperation = "destination-out";
    bgCtx.fill();
    bgCtx.restore();

    // 为缺口画上半透明内阴影和高光边，增强立体质感
    bgCtx.save();
    drawPuzzlePath(bgCtx, px, py, size);
    bgCtx.strokeStyle = "rgba(0, 0, 0, 0.25)";
    bgCtx.lineWidth = 2;
    bgCtx.stroke();
    bgCtx.fillStyle = "rgba(0, 0, 0, 0.1)";
    bgCtx.fill();
    bgCtx.restore();

    return {
      bgUrl: bgCanvas.toDataURL("image/png"),
      puzzleUrl: puzzleCanvas.toDataURL("image/png"),
    };
  }, []);

  const handleVerify = async (data: { x: number }) => {
    // 物理位移 data.x 加去偏置 offset (8) 即为缺口真实的物理像素坐标 px
    const offset = 8;
    const w = 280;
    const xPercent = ((data.x + offset) / w) * 100;

    try {
      const res = await authApi.verifySlider({
        captchaKey,
        xPercent,
      });

      if (res.success) {
        setVerified(true);
        onSuccess(captchaKey);
        return Promise.resolve();
      } else {
        return Promise.reject();
      }
    } catch {
      return Promise.reject();
    }
  };

  const handleRefresh = () => {
    setVerified(false);
    captchaRef.current?.refresh();
  };

  // 换算拼图组件在大图上方绝对定位的 top 像素值
  const puzzleTop = Math.round(150 * (pyTarget / 100)) - 8;

  return (
    <div className="w-full select-none">
      {verified ? (
        <div className="flex h-10 w-full items-center justify-center gap-2 bg-emerald-500/10 text-emerald-600 rounded-lg border border-emerald-500/20 duration-300">
          <CheckCircle2 className="h-4 w-4 animate-bounce" />
          <span className="text-xs font-semibold">{t("auth.captchaSliderSuccess")}</span>
        </div>
      ) : (
        <div className="w-full">
          <SliderCaptcha
            actionRef={captchaRef}
            mode="float"
            showJigsawOnActive
            showRefreshIcon
            bgSize={{ width: 280, height: 150 }}
            puzzleSize={{
              width: 60,
              height: 60,
              top: puzzleTop,
            }}
            styles={{
              control: {
                width: "100%",
              }
            }}
            style={{ width: "100%" }}
            tipText={{
              default: t("auth.captchaSliderDefault"),
              moving: t("auth.captchaSliderMoving"),
              verifying: t("auth.captchaSliderVerifying"),
              success: t("auth.captchaSliderSuccess"),
              error: t("auth.captchaSliderError"),
            }}
            request={initCaptcha}
            onVerify={handleVerify}
            autoRefreshOnError
            className="w-full rounded-lg select-none"
          />
        </div>
      )}
    </div>
  );
}
export default PuzzleCaptcha;
