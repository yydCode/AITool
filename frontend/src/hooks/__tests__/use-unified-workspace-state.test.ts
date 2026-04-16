import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useUnifiedWorkspaceState } from "@/hooks/use-unified-workspace-state";
import { createEmptyMagicEraserMask } from "@/lib/magic-eraser-mask";
import type { ToolAssetInput } from "@/types/contracts";

describe("useUnifiedWorkspaceState", () => {
  it("在工具切换时保留共享上传，并按工具分桶记忆参数状态", () => {
    const { result } = renderHook(() =>
      useUnifiedWorkspaceState({
        initialSelectedSlug: "background-remover",
      }),
    );
    const sharedAsset: ToolAssetInput = {
      url: "data:image/png;base64,AAAA",
      filename: "demo.png",
      mime_type: "image/png",
      size_bytes: 128,
      width: 16,
      height: 16,
    };

    act(() => {
      result.current.setSharedInputAsset(sharedAsset);
      result.current.updateToolSession(
        "background-remover",
        (previous) => ({
          ...previous,
          prompt: "remove background",
          optionValue: "4",
          backgroundRemoverOptions: {
            ...previous.backgroundRemoverOptions,
            featherStrength: 60,
            outputFormat: "webp",
          },
        }),
        "2",
      );
      result.current.setSelectedSlug("magic-eraser");
      result.current.updateToolSession("magic-eraser", (previous) => ({
        ...previous,
        prompt: "erase logo",
      }));
      result.current.setSelectedSlug("background-remover");
    });

    const backgroundSession = result.current.resolveToolSession({
      slug: "background-remover",
      defaultOptionValue: "2",
    });
    const eraserSession = result.current.resolveToolSession({
      slug: "magic-eraser",
    });

    expect(result.current.state.sharedInputAsset).toEqual(sharedAsset);
    expect(backgroundSession.prompt).toBe("remove background");
    expect(backgroundSession.optionValue).toBe("4");
    expect(backgroundSession.backgroundRemoverOptions.featherStrength).toBe(60);
    expect(backgroundSession.backgroundRemoverOptions.outputFormat).toBe("webp");
    expect(eraserSession.prompt).toBe("erase logo");
    expect(result.current.state.selectedSlug).toBe("background-remover");
  });

  it("首次访问未初始化工具时，按默认值构建独立会话状态", () => {
    const { result } = renderHook(() =>
      useUnifiedWorkspaceState({
        initialSelectedSlug: "background-remover",
      }),
    );

    const upscalerSession = result.current.resolveToolSession({
      slug: "image-upscaler",
      defaultOptionValue: "2",
    });

    expect(upscalerSession.prompt).toBe("");
    expect(upscalerSession.optionValue).toBe("2");
    expect(upscalerSession.backgroundRemoverOptions.featherStrength).toBe(30);
    expect(upscalerSession.backgroundRemoverOptions.outputFormat).toBe("png");
    expect(upscalerSession.executionState).toBeNull();
    expect(upscalerSession.magicEraserMask).toEqual(createEmptyMagicEraserMask());
  });
});
