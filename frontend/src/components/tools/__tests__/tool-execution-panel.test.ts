import { describe, expect, it } from "vitest";

import { buildToolOptionsPayload } from "@/components/tools/tool-execution-panel";
import { DEFAULT_BACKGROUND_REMOVER_OPTIONS } from "@/config/workspace";
import { getToolWorkspaceCopy } from "@/lib/tool-workspace";

describe("buildToolOptionsPayload", () => {
  it("builds background remover tool options with strict key mapping", () => {
    const payload = buildToolOptionsPayload({
      toolSlug: "background-remover",
      workspace: getToolWorkspaceCopy("zh-CN", "background-remover"),
      optionValue: "unused",
      backgroundRemoverOptions: {
        recognitionType: "general",
        edgeProcessing: "auto",
        featherStrength: 110,
        outputFormat: "webp",
        keepOriginalSize: false,
      },
    });

    expect(payload).toEqual({
      recognition_type: "general",
      edge_processing: "auto",
      feather_strength: 100,
      output_format: "webp",
      keep_original_size: false,
    });
  });

  it("keeps legacy option mapping for non-background tools", () => {
    const payload = buildToolOptionsPayload({
      toolSlug: "image-upscaler",
      workspace: getToolWorkspaceCopy("zh-CN", "image-upscaler"),
      optionValue: "4",
      backgroundRemoverOptions: { ...DEFAULT_BACKGROUND_REMOVER_OPTIONS },
    });

    expect(payload).toEqual({ scale: 4 });
  });
});
