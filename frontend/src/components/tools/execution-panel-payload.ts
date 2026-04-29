import type { ToolWorkspaceCopy } from "@/lib/tool-workspace";
import type { BackgroundRemoverOptions } from "@/types/workspace";

interface BuildToolOptionsPayloadParams {
  toolSlug: string;
  workspace: ToolWorkspaceCopy;
  optionValue: string;
  backgroundRemoverOptions: BackgroundRemoverOptions;
}

function clampFeatherStrength(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * 工具执行 payload 映射必须保持稳定：
 * - 新工作台和旧工作台都共用这层契约转换；
 * - UI 可以重写，但发给后端的字段语义不能随意漂移。
 */
export function buildToolOptionsPayload({
  toolSlug,
  workspace,
  optionValue,
  backgroundRemoverOptions,
}: BuildToolOptionsPayloadParams): Record<string, string | number | boolean> {
  if (toolSlug === "generate" || toolSlug === "edit" || toolSlug === "repair") {
    if (!workspace.option) {
      return {};
    }
    return { [workspace.option.key]: optionValue };
  }

  if (toolSlug === "background-remover") {
    return {
      recognition_type: backgroundRemoverOptions.recognitionType,
      edge_processing: backgroundRemoverOptions.edgeProcessing,
      feather_strength: clampFeatherStrength(backgroundRemoverOptions.featherStrength),
      output_format: backgroundRemoverOptions.outputFormat,
      keep_original_size: backgroundRemoverOptions.keepOriginalSize,
    };
  }

  if (!workspace.option) {
    return {};
  }

  const numeric = Number(optionValue);
  if (!Number.isNaN(numeric) && optionValue.trim() !== "") {
    return { [workspace.option.key]: numeric };
  }
  return { [workspace.option.key]: optionValue };
}
