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
  /**
   * 首页与工作台首屏会重复复用这一组 scenic 资源。
   *
   * 这里统一切到同主题的 SVG 版本，目的是在不改变整体视觉语言的前提下，
   * 直接把首屏最重的一批 JPG 请求削掉，避免 `/` 与 `/tools` 首屏阶段
   * 同时加载多张 200KB~800KB 的装饰图，导致主内容迟迟不能稳定出现。
   */
  { src: "/v0/scenic-alpine-lake.svg", alt: "Alpine lake landscape photo" },
  { src: "/v0/scenic-coastal-cliff.svg", alt: "Coastal cliff landscape photo" },
  { src: "/v0/scenic-forest-mist.svg", alt: "Forest mist landscape photo" },
  { src: "/v0/scenic-desert-dunes.svg", alt: "Desert dunes landscape photo" },
  { src: "/v0/scenic-glacier-valley.svg", alt: "Mountain valley landscape photo" },
  { src: "/v0/scenic-aurora-ridge.svg", alt: "Aurora ridge landscape photo" },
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
  fr: {
    "background-remover": {
      overlayLabel: "Passage de découpe transparente",
      status: "Détourage prêt",
    },
    "image-upscaler": {
      overlayLabel: "Passage de récupération des détails",
      status: "Revue 4x",
    },
    "magic-eraser": {
      overlayLabel: "Passage de fusion des retouches",
      status: "Nettoyage prêt",
    },
    "change-background": {
      overlayLabel: "Passage de restaging de scène",
      status: "Scène studio",
    },
    "watermark-remover": {
      overlayLabel: "Passage de nettoyage d’overlay",
      status: "Export propre",
    },
    default: {
      overlayLabel: "Passage de résultat",
      status: "Aperçu prêt",
    },
  },
  es: {
    "background-remover": {
      overlayLabel: "Paso de borde transparente",
      status: "Recorte listo",
    },
    "image-upscaler": {
      overlayLabel: "Paso de recuperación de detalle",
      status: "Revisión 4x",
    },
    "magic-eraser": {
      overlayLabel: "Paso de mezcla de reparación",
      status: "Limpieza lista",
    },
    "change-background": {
      overlayLabel: "Paso de reescenificación",
      status: "Escena de estudio",
    },
    "watermark-remover": {
      overlayLabel: "Paso de limpieza de superposición",
      status: "Exportación limpia",
    },
    default: {
      overlayLabel: "Paso de resultado",
      status: "Vista previa lista",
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
