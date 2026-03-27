import type { Locale } from "@/types/marketing";

export interface StageAsset {
  src: string;
  alt: string;
}

export interface ToolStageMedia {
  primary: StageAsset;
  secondary: StageAsset;
  accent: StageAsset;
}

export interface ToolStageCopy {
  overlayLabel: string;
  status: string;
}

export const v0Gallery: StageAsset[] = [
  { src: "/v0/scenic-alpine-lake.jpg", alt: "Alpine lake landscape photo" },
  { src: "/v0/scenic-coastal-cliff.jpg", alt: "Coastal cliff landscape photo" },
  { src: "/v0/scenic-forest-mist.jpg", alt: "Forest mist landscape photo" },
  { src: "/v0/scenic-desert-dunes.jpg", alt: "Desert dunes landscape photo" },
  { src: "/v0/scenic-glacier-valley.jpg", alt: "Mountain valley landscape photo" },
  { src: "/v0/scenic-aurora-ridge.jpg", alt: "Aurora ridge landscape photo" },
];

const toolStageMedia: Record<string, ToolStageMedia> = {
  "background-remover": {
    primary: v0Gallery[0],
    secondary: v0Gallery[3],
    accent: v0Gallery[5],
  },
  "image-upscaler": {
    primary: v0Gallery[1],
    secondary: v0Gallery[4],
    accent: v0Gallery[5],
  },
  "magic-eraser": {
    primary: v0Gallery[2],
    secondary: v0Gallery[0],
    accent: v0Gallery[5],
  },
  "change-background": {
    primary: v0Gallery[3],
    secondary: v0Gallery[1],
    accent: v0Gallery[5],
  },
  "watermark-remover": {
    primary: v0Gallery[4],
    secondary: v0Gallery[2],
    accent: v0Gallery[5],
  },
};

/**
 * 预览舞台的局部文案全部集中在这里。
 *
 * 这样做的目的不是把所有文案都堆回配置，而是把“工具静态舞台 copy”
 * 从组件里抽离出来，避免组件继续出现 `locale === "zh-CN"` 这类分支。
 */
const toolStageCopyMap: Record<Locale, Record<string, ToolStageCopy>> = {
  en: {
    "background-remover": {
      overlayLabel: "Transparent edge pass",
      status: "Cutout ready",
    },
    "image-upscaler": {
      overlayLabel: "Detail recovery pass",
      status: "4x review",
    },
    "magic-eraser": {
      overlayLabel: "Repair blend pass",
      status: "Cleanup ready",
    },
    "change-background": {
      overlayLabel: "Scene restage pass",
      status: "Studio scene",
    },
    "watermark-remover": {
      overlayLabel: "Overlay cleanup pass",
      status: "Clean export",
    },
    default: {
      overlayLabel: "Result pass",
      status: "Preview ready",
    },
  },
  "zh-CN": {
    "background-remover": {
      overlayLabel: "透明边缘处理",
      status: "抠图就绪",
    },
    "image-upscaler": {
      overlayLabel: "细节增强处理",
      status: "高清复检",
    },
    "magic-eraser": {
      overlayLabel: "局部修补处理",
      status: "清理完成",
    },
    "change-background": {
      overlayLabel: "场景重设处理",
      status: "影棚场景",
    },
    "watermark-remover": {
      overlayLabel: "覆盖层清理",
      status: "干净导出",
    },
    default: {
      overlayLabel: "结果处理",
      status: "可预览",
    },
  },
};

export function getToolStageMedia(slug: string): ToolStageMedia {
  return toolStageMedia[slug] ?? toolStageMedia["background-remover"];
}

export function getToolStageCopy(locale: Locale, slug: string): ToolStageCopy {
  const localeCopy = toolStageCopyMap[locale];
  return localeCopy[slug] ?? localeCopy.default;
}
