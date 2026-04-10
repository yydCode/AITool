import { describe, expect, it } from "vitest";

import { resolveWorkspaceToolSelection } from "@/lib/workspace-tool-selection";

describe("resolveWorkspaceToolSelection", () => {
  const availableSlugs = [
    "background-remover",
    "image-upscaler",
    "magic-eraser",
  ];

  it("优先使用 query 参数并进行大小写归一化", () => {
    const result = resolveWorkspaceToolSelection({
      requestedSlug: "MAGIC-Eraser",
      initialToolSlug: "background-remover",
      availableSlugs,
    });

    expect(result.resolvedSlug).toBe("magic-eraser");
    expect(result.normalizedRequestedSlug).toBe("magic-eraser");
  });

  it("query 参数非法时回退到默认工具", () => {
    const result = resolveWorkspaceToolSelection({
      requestedSlug: "not-exist",
      initialToolSlug: "image-upscaler",
      availableSlugs,
    });

    expect(result.resolvedSlug).toBe("background-remover");
    expect(result.normalizedRequestedSlug).toBe("not-exist");
  });

  it("无 query 时使用 initialToolSlug，若也不存在则回退首个工具", () => {
    const validInitial = resolveWorkspaceToolSelection({
      initialToolSlug: "image-upscaler",
      availableSlugs,
    });
    const invalidInitial = resolveWorkspaceToolSelection({
      initialToolSlug: "invalid-slug",
      availableSlugs,
    });

    expect(validInitial.resolvedSlug).toBe("image-upscaler");
    expect(invalidInitial.resolvedSlug).toBe("background-remover");
  });
});

