import { describe, expect, it } from "vitest";

import { getWorkspaceLayoutProfile } from "@/components/tools/figma-workspace/layout-profile";

describe("getWorkspaceLayoutProfile", () => {
  it("keeps the regular desktop profile aligned with the pixel baseline", () => {
    expect(getWorkspaceLayoutProfile("regular")).toEqual({
      canvasHeight: 575,
      referenceCardSize: 92,
      addReferenceCardWidth: 120,
      addMoreCardSize: 92,
      promptHeight: 126,
      negativePromptHeight: 82,
      bottomActionsCompact: false,
      settingsGridCompact: false,
    });
  });

  it("uses a denser but still fully visible compact desktop profile", () => {
    expect(getWorkspaceLayoutProfile("compact")).toEqual({
      canvasHeight: 190,
      referenceCardSize: 64,
      addReferenceCardWidth: 82,
      addMoreCardSize: 64,
      promptHeight: 58,
      negativePromptHeight: 38,
      bottomActionsCompact: true,
      settingsGridCompact: true,
    });
  });
});
