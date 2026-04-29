import type { Locale } from "@/types/marketing";

export interface ToolCatalogEntry {
  creditSummary: string;
  bestFor: string;
  useCases: string[];
}

const toolCatalogByLocale: Record<
  Locale,
  Record<string, ToolCatalogEntry>
> = {
  en: {
    "background-remover": {
      creditSummary: "From 1 credit / run",
      bestFor: "Best for product cutouts",
      useCases: ["White background export", "Marketplace listing", "Clean catalog images"],
    },
    "image-upscaler": {
      creditSummary: "From 2 credits / run",
      bestFor: "Best for low-res recovery",
      useCases: ["Soft source rescue", "PDP detail upgrade", "Campaign image sharpening"],
    },
    "magic-eraser": {
      creditSummary: "From 2 credits / run",
      bestFor: "Best for local cleanup",
      useCases: ["Remove distractions", "Clear props", "Repair busy scenes"],
    },
    "change-background": {
      creditSummary: "From 3 credits / run",
      bestFor: "Best for ecommerce restaging",
      useCases: ["Studio reset", "Lifestyle backdrop", "Promo scene refresh"],
    },
    "watermark-remover": {
      creditSummary: "From 2 credits / run",
      bestFor: "Best for source recovery",
      useCases: ["Text mark cleanup", "Logo removal", "Asset reuse"],
    },
  },
  "zh-CN": {
    "background-remover": {
      creditSummary: "每次约 1 积分起",
      bestFor: "适合商品抠图",
      useCases: ["白底导出", "电商上架图", "目录图清理"],
    },
    "image-upscaler": {
      creditSummary: "每次约 2 积分起",
      bestFor: "适合低清图修复",
      useCases: ["模糊源图增强", "详情图清晰化", "活动图锐化"],
    },
    "magic-eraser": {
      creditSummary: "每次约 2 积分起",
      bestFor: "适合局部清理",
      useCases: ["移除干扰物", "清掉道具", "修补复杂背景"],
    },
    "change-background": {
      creditSummary: "每次约 3 积分起",
      bestFor: "适合商品重置场景",
      useCases: ["棚拍背景替换", "生活化场景", "活动主图重设"],
    },
    "watermark-remover": {
      creditSummary: "每次约 2 积分起",
      bestFor: "适合素材回收",
      useCases: ["文字水印清理", "Logo 去除", "旧素材复用"],
    },
  },
  fr: {
    "background-remover": {
      creditSummary: "À partir de 1 crédit / exécution",
      bestFor: "Idéal pour les détourages produit",
      useCases: ["Fond blanc", "Marketplace", "Catalogue propre"],
    },
    "image-upscaler": {
      creditSummary: "À partir de 2 crédits / exécution",
      bestFor: "Idéal pour récupérer une image faible",
      useCases: ["Source floue", "Zoom PDP", "Visuels campagne"],
    },
    "magic-eraser": {
      creditSummary: "À partir de 2 crédits / exécution",
      bestFor: "Idéal pour le nettoyage local",
      useCases: ["Supprimer un élément", "Nettoyer un accessoire", "Réparer la scène"],
    },
    "change-background": {
      creditSummary: "À partir de 3 crédits / exécution",
      bestFor: "Idéal pour restager un produit",
      useCases: ["Studio", "Lifestyle", "Campagne"],
    },
    "watermark-remover": {
      creditSummary: "À partir de 2 crédits / exécution",
      bestFor: "Idéal pour récupérer une ressource",
      useCases: ["Texte", "Logo", "Réutilisation"],
    },
  },
  es: {
    "background-remover": {
      creditSummary: "Desde 1 crédito / ejecución",
      bestFor: "Ideal para recortes de producto",
      useCases: ["Fondo blanco", "Marketplace", "Catálogo limpio"],
    },
    "image-upscaler": {
      creditSummary: "Desde 2 créditos / ejecución",
      bestFor: "Ideal para recuperar baja resolución",
      useCases: ["Fuente borrosa", "Detalle PDP", "Campañas"],
    },
    "magic-eraser": {
      creditSummary: "Desde 2 créditos / ejecución",
      bestFor: "Ideal para limpieza local",
      useCases: ["Quitar distracciones", "Eliminar props", "Reparar escena"],
    },
    "change-background": {
      creditSummary: "Desde 3 créditos / ejecución",
      bestFor: "Ideal para reescenificar producto",
      useCases: ["Escena estudio", "Escena lifestyle", "Visual promo"],
    },
    "watermark-remover": {
      creditSummary: "Desde 2 créditos / ejecución",
      bestFor: "Ideal para recuperar assets",
      useCases: ["Texto", "Logo", "Reutilización"],
    },
  },
};

export function getToolCatalogEntry(locale: Locale, slug: string): ToolCatalogEntry | null {
  return toolCatalogByLocale[locale][slug] ?? null;
}
