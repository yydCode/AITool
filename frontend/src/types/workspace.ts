export interface BackgroundRemoverOptions {
  recognitionType: "general";
  edgeProcessing: "auto";
  featherStrength: number;
  outputFormat: "png" | "webp";
  keepOriginalSize: boolean;
}
