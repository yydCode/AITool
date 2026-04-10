"use client";

import { useEffect, useMemo, useState } from "react";

/**
 * 归一化采样区域，所有坐标都基于 [0, 1] 的比例值。
 *
 * 设计意图：
 * - 组件层只关心“在图片哪个区域读亮度”，不需要关心真实像素尺寸。
 * - 使用比例坐标后，卡片在不同分辨率与 DPR 下都能复用同一套采样逻辑。
 */
export interface OverlaySampleRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

type OverlayTone = "light" | "dark";

const DEFAULT_TONE: OverlayTone = "light";
const OVERLAY_TONE_DETECTOR_VERSION = "v2";
const toneCache = new Map<string, OverlayTone>();
const imagePromiseCache = new Map<string, Promise<HTMLImageElement>>();

/**
 * 两组候选文字颜色的相对亮度（基于 sRGB 线性化后计算）。
 *
 * 设计意图：
 * - 不再使用固定阈值，而是比较“白字 vs 深字”的真实对比度；
 * - 用同一套算法覆盖深色与浅色主题，避免主题切换后策略漂移。
 */
const LIGHT_TEXT_LUMINANCE = 1;
const DARK_TEXT_LUMINANCE = relativeLuminanceFromSrgb(9, 9, 11);
const OVERLAY_LUMINANCE = relativeLuminanceFromSrgb(5, 7, 11);

function buildCacheKey(src: string, sampleRegion: OverlaySampleRegion): string {
  return `${OVERLAY_TONE_DETECTOR_VERSION}|${src}|${sampleRegion.x},${sampleRegion.y},${sampleRegion.width},${sampleRegion.height}`;
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(1, value));
}

function toLinearSrgbChannel(channel: number): number {
  const normalized = channel / 255;
  if (normalized <= 0.04045) {
    return normalized / 12.92;
  }
  return ((normalized + 0.055) / 1.055) ** 2.4;
}

function relativeLuminanceFromSrgb(red: number, green: number, blue: number): number {
  const linearRed = toLinearSrgbChannel(red);
  const linearGreen = toLinearSrgbChannel(green);
  const linearBlue = toLinearSrgbChannel(blue);
  return linearRed * 0.2126 + linearGreen * 0.7152 + linearBlue * 0.0722;
}

function getContrastRatio(luminanceA: number, luminanceB: number): number {
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + 0.05) / (darker + 0.05);
}

function chooseOverlayTone(backgroundLuminance: number): OverlayTone {
  /**
   * 基于对比度做二值决策，而不是单阈值：
   * - `light` 对应浅色文字；
   * - `dark` 对应深色文字；
   * - 谁的 WCAG 对比度更高，就选谁。
   */
  const lightTextContrast = getContrastRatio(LIGHT_TEXT_LUMINANCE, backgroundLuminance);
  const darkTextContrast = getContrastRatio(DARK_TEXT_LUMINANCE, backgroundLuminance);
  return lightTextContrast >= darkTextContrast ? "light" : "dark";
}

function normalizeSampleRegion(sampleRegion: OverlaySampleRegion): OverlaySampleRegion {
  const x = clampRatio(sampleRegion.x);
  const y = clampRatio(sampleRegion.y);
  const width = clampRatio(sampleRegion.width);
  const height = clampRatio(sampleRegion.height);

  return {
    x,
    y,
    width: Math.max(0.01, Math.min(width, 1 - x)),
    height: Math.max(0.01, Math.min(height, 1 - y)),
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imagePromiseCache.get(src);
  if (cached) {
    return cached;
  }

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";

    image.onload = () => resolve(image);
    image.onerror = () => {
      imagePromiseCache.delete(src);
      reject(new Error(`Failed to load image: ${src}`));
    };
    image.src = src;
  });

  imagePromiseCache.set(src, promise);
  return promise;
}

function getAverageLuminance(
  imageData: ImageData,
  sampleRegion: OverlaySampleRegion,
): number {
  const { data } = imageData;
  const width = imageData.width;
  const height = imageData.height;

  let luminanceSum = 0;
  let weightSum = 0;

  /**
   * 这里按 RGBA 四通道遍历像素，使用感知亮度公式计算平均值。
   *
   * 说明：
   * - alpha 用作权重，避免透明区域把亮度结果拉向 0；
   * - 感知亮度使用人眼更敏感的绿色通道权重（0.7152）。
   */
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3] / 255;
    if (alpha <= 0.02) {
      continue;
    }

    const red = data[index];
    const green = data[index + 1];
    const blue = data[index + 2];

    const pixelIndex = index / 4;
    const pixelY = Math.floor(pixelIndex / width);
    const normalizedLocalY = (pixelY + 0.5) / height;

    /**
     * 这里把 UI 上真实存在的“黑色竖向遮罩渐变”纳入亮度估算。
     *
     * 背景说明：
     * - 卡片图层上覆盖了 `rgba(5,7,11,...)` 的黑色渐变；
     * - 如果只看原图亮度，会把一些实际已被压暗的区域误判为“亮背景”，
     *   从而错误地选择深色标题；
     * - 因此需要先估算该像素在遮罩后的有效亮度，再参与全局均值。
     */
    const normalizedGlobalY = sampleRegion.y + normalizedLocalY * sampleRegion.height;
    const clampedY = Math.max(0, Math.min(1, normalizedGlobalY));
    const overlayAlpha = clampedY <= 0.42
      ? 0.02 + (clampedY / 0.42) * (0.17 - 0.02)
      : 0.17 + ((clampedY - 0.42) / 0.58) * (0.88 - 0.17);

    const luminance = relativeLuminanceFromSrgb(red, green, blue);
    const effectiveLuminance = luminance * (1 - overlayAlpha) + OVERLAY_LUMINANCE * overlayAlpha;

    luminanceSum += effectiveLuminance * alpha;
    weightSum += alpha;
  }

  if (weightSum === 0) {
    return 0;
  }

  return luminanceSum / weightSum;
}

async function detectOverlayTone(src: string, sampleRegion: OverlaySampleRegion): Promise<OverlayTone> {
  const image = await loadImage(src);
  const safeRegion = normalizeSampleRegion(sampleRegion);

  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = 96;
  sampleCanvas.height = 96;

  const context = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    return DEFAULT_TONE;
  }

  const sourceX = Math.floor(image.naturalWidth * safeRegion.x);
  const sourceY = Math.floor(image.naturalHeight * safeRegion.y);
  const sourceWidth = Math.max(1, Math.floor(image.naturalWidth * safeRegion.width));
  const sourceHeight = Math.max(1, Math.floor(image.naturalHeight * safeRegion.height));

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    sampleCanvas.width,
    sampleCanvas.height,
  );

  const imageData = context.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height);
  const averageLuminance = getAverageLuminance(imageData, safeRegion);

  /**
   * 二值决策基于对比度：
   * - 采样背景分别与浅色文字、深色文字比较；
   * - 选择对比度更高的一侧，保证可读性优先。
   */
  return chooseOverlayTone(averageLuminance);
}

interface UseImageOverlayToneOptions {
  src: string;
  sampleRegion: OverlaySampleRegion;
}

export function useImageOverlayTone({ src, sampleRegion }: UseImageOverlayToneOptions): OverlayTone {
  const cacheKey = useMemo(() => buildCacheKey(src, sampleRegion), [sampleRegion, src]);
  const [, setToneVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    if (toneCache.has(cacheKey)) {
      return () => {
        cancelled = true;
      };
    }

    void detectOverlayTone(src, sampleRegion)
      .then((detectedTone) => {
        if (cancelled) {
          return;
        }

        toneCache.set(cacheKey, detectedTone);
        /**
         * 仅在异步采样完成后触发一次刷新，让组件从全局缓存读取新色调。
         *
         * 这样可以避免在 effect 主体里做同步 setState，满足 Hooks 规则，
         * 同时减少重复采样带来的额外渲染。
         */
        setToneVersion((version) => version + 1);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        toneCache.set(cacheKey, DEFAULT_TONE);
        setToneVersion((version) => version + 1);
      });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, sampleRegion, src]);

  return toneCache.get(cacheKey) ?? DEFAULT_TONE;
}
