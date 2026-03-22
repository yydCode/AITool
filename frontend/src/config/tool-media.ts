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

export function getToolStageMedia(slug: string): ToolStageMedia {
  return toolStageMedia[slug] ?? toolStageMedia["background-remover"];
}

export function getToolStageCopy(locale: Locale, slug: string): ToolStageCopy {
  const zh = locale === "zh-CN";

  switch (slug) {
    case "background-remover":
      return {
        overlayLabel: zh ? "透明边缘处理" : "Transparent edge pass",
        status: zh ? "抠图就绪" : "Cutout ready",
      };
    case "image-upscaler":
      return {
        overlayLabel: zh ? "细节增强处理" : "Detail recovery pass",
        status: zh ? "高清复检" : "4x review",
      };
    case "magic-eraser":
      return {
        overlayLabel: zh ? "局部修补处理" : "Repair blend pass",
        status: zh ? "清理完成" : "Cleanup ready",
      };
    case "change-background":
      return {
        overlayLabel: zh ? "场景重设处理" : "Scene restage pass",
        status: zh ? "影棚场景" : "Studio scene",
      };
    case "watermark-remover":
      return {
        overlayLabel: zh ? "覆盖层清理" : "Overlay cleanup pass",
        status: zh ? "干净导出" : "Clean export",
      };
    default:
      return {
        overlayLabel: zh ? "结果处理" : "Result pass",
        status: zh ? "可预览" : "Preview ready",
      };
  }
}
