import type { BackgroundRemoverOptions } from "@/types/workspace";

export const DEFAULT_BACKGROUND_REMOVER_OPTIONS: BackgroundRemoverOptions = {
  recognitionType: "general",
  edgeProcessing: "auto",
  featherStrength: 30,
  outputFormat: "png",
  keepOriginalSize: true,
};
