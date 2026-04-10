"use client";

import type { CSSProperties } from "react";

import { useImageOverlayTone, type OverlaySampleRegion } from "@/hooks/use-image-overlay-tone";

interface AdaptiveOverlayCopyProps {
  imageSrc: string;
  title: string;
  description: string;
  titleClassName: string;
  descriptionClassName: string;
  titleSampleRegion?: OverlaySampleRegion;
  descriptionSampleRegion?: OverlaySampleRegion;
}

const DEFAULT_TITLE_SAMPLE_REGION: OverlaySampleRegion = {
  x: 0.06,
  y: 0.62,
  width: 0.56,
  height: 0.14,
};

const DEFAULT_DESCRIPTION_SAMPLE_REGION: OverlaySampleRegion = {
  x: 0.06,
  y: 0.74,
  width: 0.66,
  height: 0.2,
};

const lightTitleShadow: CSSProperties = {
  textShadow: "0 2px 8px rgba(3, 6, 12, 0.58)",
};

const lightDescriptionShadow: CSSProperties = {
  textShadow: "0 1px 6px rgba(3, 6, 12, 0.52)",
};

const darkTitleShadow: CSSProperties = {
  textShadow: "0 1px 5px rgba(255, 255, 255, 0.35)",
};

const darkDescriptionShadow: CSSProperties = {
  textShadow: "0 1px 4px rgba(255, 255, 255, 0.28)",
};

/**
 * 图层文案的二值对比组件。
 *
 * 目标：
 * - 在客户端根据底图采样结果只输出两种文字方案（浅色或深色）；
 * - 保持标题与描述的层级关系，不因为自动切换导致视觉跳变过大；
 * - 让营销页卡片与工具页卡片复用同一套规则，避免出现两个实现分叉。
 */
export function AdaptiveOverlayCopy({
  imageSrc,
  title,
  description,
  titleClassName,
  descriptionClassName,
  titleSampleRegion = DEFAULT_TITLE_SAMPLE_REGION,
  descriptionSampleRegion = DEFAULT_DESCRIPTION_SAMPLE_REGION,
}: AdaptiveOverlayCopyProps) {
  const titleTone = useImageOverlayTone({ src: imageSrc, sampleRegion: titleSampleRegion });
  const descriptionTone = useImageOverlayTone({ src: imageSrc, sampleRegion: descriptionSampleRegion });

  const isTitleDarkText = titleTone === "dark";
  const isDescriptionDarkText = descriptionTone === "dark";

  const titleToneClass = isTitleDarkText
    ? "v0-overlay-title v0-overlay-title-dark"
    : "v0-overlay-title v0-overlay-title-light";
  const descriptionToneClass = isDescriptionDarkText
    ? "v0-overlay-description v0-overlay-description-dark"
    : "v0-overlay-description v0-overlay-description-light";

  return (
    <div data-overlay-tone-title={titleTone} data-overlay-tone-description={descriptionTone}>
      <p className={[titleClassName, titleToneClass].filter(Boolean).join(" ")} style={isTitleDarkText ? darkTitleShadow : lightTitleShadow}>
        {title}
      </p>
      <p className={[descriptionClassName, descriptionToneClass].filter(Boolean).join(" ")} style={isDescriptionDarkText ? darkDescriptionShadow : lightDescriptionShadow}>
        {description}
      </p>
    </div>
  );
}
