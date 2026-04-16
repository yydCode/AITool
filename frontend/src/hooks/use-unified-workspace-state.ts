"use client";

import { useCallback, useMemo, useState } from "react";

import { DEFAULT_BACKGROUND_REMOVER_OPTIONS } from "@/config/workspace";
import type { ToolAssetInput } from "@/types/contracts";
import type { MagicEraserMaskDefinition } from "@/types/magic-eraser-mask";
import type { BackgroundRemoverOptions } from "@/types/workspace";
import { createEmptyMagicEraserMask } from "@/lib/magic-eraser-mask";
import type { ToolExecutionSnapshot } from "@/hooks/use-tool-execution";

interface ToolSessionState {
  prompt: string;
  optionValue: string;
  backgroundRemoverOptions: BackgroundRemoverOptions;
  magicEraserMask: MagicEraserMaskDefinition;
  executionState: ToolExecutionSnapshot | null;
}

interface UseUnifiedWorkspaceStateOptions {
  initialSelectedSlug: string;
}

interface ResolveToolSessionParams {
  slug: string;
  defaultOptionValue?: string;
}

function createSessionState(defaultOptionValue = ""): ToolSessionState {
  return {
    prompt: "",
    optionValue: defaultOptionValue,
    backgroundRemoverOptions: { ...DEFAULT_BACKGROUND_REMOVER_OPTIONS },
    magicEraserMask: createEmptyMagicEraserMask(),
    executionState: null,
  };
}

/**
 * 统一工作台状态容器。
 *
 * 职责拆分：
 * - 维护当前选中工具；
 * - 维护全局共享上传资产（一次上传，多工具复用）；
 * - 维护工具级状态分桶（提示词/选项/遮罩/最近输出）。
 */
export function useUnifiedWorkspaceState({ initialSelectedSlug }: UseUnifiedWorkspaceStateOptions) {
  const [selectedSlug, setSelectedSlug] = useState(initialSelectedSlug);
  const [sharedInputAsset, setSharedInputAsset] = useState<ToolAssetInput | null>(null);
  const [toolSessionBySlug, setToolSessionBySlug] = useState<Record<string, ToolSessionState>>({});

  const resolveToolSession = useCallback(
    ({ slug, defaultOptionValue = "" }: ResolveToolSessionParams): ToolSessionState => {
      const session = toolSessionBySlug[slug];
      if (session) {
        return session;
      }

      return createSessionState(defaultOptionValue);
    },
    [toolSessionBySlug],
  );

  const updateToolSession = useCallback(
    (slug: string, updater: (previous: ToolSessionState) => ToolSessionState, defaultOptionValue = "") => {
      setToolSessionBySlug((previous) => {
        const current = previous[slug] ?? createSessionState(defaultOptionValue);
        return {
          ...previous,
          [slug]: updater(current),
        };
      });
    },
    [],
  );

  const state = useMemo(
    () => ({
      selectedSlug,
      sharedInputAsset,
      toolSessionBySlug,
    }),
    [selectedSlug, sharedInputAsset, toolSessionBySlug],
  );

  return {
    state,
    setSelectedSlug,
    setSharedInputAsset,
    resolveToolSession,
    updateToolSession,
  };
}

export type { ToolSessionState };
