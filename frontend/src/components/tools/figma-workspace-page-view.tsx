"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import type { ToolExecutionSnapshot } from "@/hooks/use-tool-execution";
import { useUnifiedWorkspaceState } from "@/hooks/use-unified-workspace-state";
import { fetchCapabilityDetailOrNull } from "@/services/capabilities";
import type { CapabilityDetail, CapabilitySummary, ToolAssetInput } from "@/types/contracts";
import type { MagicEraserMaskDefinition } from "@/types/magic-eraser-mask";
import type { Locale } from "@/types/marketing";
import type { BackgroundRemoverOptions } from "@/types/workspace";
import { getToolWorkspaceCopy } from "@/lib/tool-workspace";

import { Header } from "./figma-workspace/Header";
import { WorkspaceExecutionPanel } from "./figma-workspace/WorkspaceExecutionPanel";
import { resolveWorkspaceDensity, resolveWorkspaceViewportMode } from "./figma-workspace/responsive-profile";
import {
  Sidebar,
  type WorkspaceDensity,
  type WorkspaceMode,
  type WorkspaceVersionItem,
  type WorkspaceViewportMode,
} from "./figma-workspace/Sidebar";

interface FigmaWorkspacePageViewProps {
  locale: Locale;
  capabilities: CapabilitySummary[];
  initialCapabilitySlug?: string | null;
  legacyToolSlug?: string | null;
  initialCapabilityDetailBySlug?: Record<string, CapabilityDetail>;
}

const LEGACY_CAPABILITY_BY_TOOL_SLUG: Record<string, WorkspaceMode> = {
  "background-remover": "edit",
  "image-upscaler": "generate",
  "magic-eraser": "repair",
  "change-background": "edit",
  "watermark-remover": "repair",
};

const DEFAULT_CAPABILITY_BY_MODE: Record<WorkspaceMode, string> = {
  generate: "generate",
  edit: "edit",
  repair: "repair",
};

const PRESET_LABEL_BY_SLUG: Record<string, string> = {
  generate: "Generate",
  edit: "Edit",
  repair: "Repair",
};

const PRESETS_BY_MODE: Record<WorkspaceMode, Array<{ slug: string; label: string }>> = {
  generate: [{ slug: "generate", label: "Generate" }],
  edit: [{ slug: "edit", label: "Edit" }],
  repair: [{ slug: "repair", label: "Repair" }],
};

const versionPlaceholderThumbs = [
  "/v0/professional-headshot-1.png",
  "/v0/scenic-forest-mist.jpg",
  "/v0/scenic-alpine-lake.jpg",
  "/v0/scenic-desert-dunes.jpg",
] as const;

const DEMO_BAG_THUMB = "/workspace-demo/bag-thumb.png";
const DEMO_VASE_THUMB = "/workspace-demo/vase-thumb.png";

const demoVersions: WorkspaceVersionItem[] = [
  { id: "demo-v4", title: "v4", timeLabel: "2m ago", thumbnailUrl: DEMO_BAG_THUMB, current: true },
  { id: "demo-v3", title: "v3", timeLabel: "8m ago", thumbnailUrl: DEMO_VASE_THUMB },
  { id: "demo-v2", title: "v2", timeLabel: "16m ago", thumbnailUrl: DEMO_VASE_THUMB },
  { id: "demo-v1", title: "v1", timeLabel: "24m ago", thumbnailUrl: DEMO_VASE_THUMB },
];

const FIGMA_WORKSPACE_THEME_STYLE: CSSProperties = {
  colorScheme: "light",
  fontFamily: 'var(--font-body), "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  background: "#f7f5f1",
  color: "#1f2937",
  ["--v0-bg" as string]: "#f7f5f1",
  ["--v0-bg-soft" as string]: "#faf8f4",
  ["--v0-bg-elevated" as string]: "#ffffff",
  ["--v0-panel" as string]: "rgba(255, 255, 255, 0.78)",
  ["--v0-panel-strong" as string]: "rgba(255, 255, 255, 0.96)",
  ["--v0-panel-muted" as string]: "rgba(31, 41, 55, 0.035)",
  ["--v0-border" as string]: "rgba(15, 23, 42, 0.1)",
  ["--v0-border-strong" as string]: "rgba(15, 23, 42, 0.16)",
  ["--v0-text" as string]: "#1f2937",
  ["--v0-text-2" as string]: "#344255",
  ["--v0-text-3" as string]: "#697589",
  ["--v0-accent" as string]: "#2f3742",
  ["--v0-accent-dark" as string]: "#ffffff",
  ["--v0-shadow" as string]: "0 24px 60px -42px rgba(15, 23, 42, 0.22)",
};

const WORKSPACE_SHELL_GRID_STYLE: CSSProperties = {
  gridTemplateColumns: "minmax(184px, 224fr) minmax(0, 1312fr)",
};

function normalizeCapabilitySlug(initialCapabilitySlug?: string | null, legacyToolSlug?: string | null): string {
  if (initialCapabilitySlug && PRESET_LABEL_BY_SLUG[initialCapabilitySlug]) {
    return initialCapabilitySlug;
  }
  if (legacyToolSlug && LEGACY_CAPABILITY_BY_TOOL_SLUG[legacyToolSlug]) {
    return LEGACY_CAPABILITY_BY_TOOL_SLUG[legacyToolSlug];
  }
  return "edit";
}

/**
 * 工作台页容器负责两件事：
 * 1. 继续维持既有 tool slug 路由和执行状态；
 * 2. 对外把 UI 收敛成 mode-driven 的高保真工作台。
 */
export function FigmaWorkspacePageView({
  locale,
  capabilities,
  initialCapabilitySlug = null,
  legacyToolSlug = null,
  initialCapabilityDetailBySlug = {},
}: FigmaWorkspacePageViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const capabilityParam = searchParams.get("capability");
  const toolParam = searchParams.get("tool");
  const resolvedToolSlug = useMemo(
    () => normalizeCapabilitySlug(capabilityParam ?? initialCapabilitySlug, toolParam ?? legacyToolSlug),
    [capabilityParam, initialCapabilitySlug, legacyToolSlug, toolParam],
  );
  const selectedMode = (resolvedToolSlug as WorkspaceMode) ?? "edit";
  const selectedPresetLabel = PRESET_LABEL_BY_SLUG[resolvedToolSlug] ?? "Edit";
  const selectedWorkspaceCopy = getToolWorkspaceCopy(locale, resolvedToolSlug);
  const selectedDefaultOptionValue = selectedWorkspaceCopy?.option?.defaultValue ?? "";
  const { state, setSelectedSlug, setSharedInputAsset, resolveToolSession, updateToolSession } = useUnifiedWorkspaceState({
    initialSelectedSlug: resolvedToolSlug,
  });
  const [toolDetailBySlug, setToolDetailBySlug] = useState<Record<string, CapabilityDetail>>(initialCapabilityDetailBySlug);
  const [workspaceDensity, setWorkspaceDensity] = useState<WorkspaceDensity>("regular");
  const [workspaceViewportMode, setWorkspaceViewportMode] = useState<WorkspaceViewportMode>("desktop");
  const requestedToolDetailsRef = useRef<Set<string>>(new Set(Object.keys(initialCapabilityDetailBySlug)));

  useEffect(() => {
    const syncWorkspaceDensity = () => {
      const nextViewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      setWorkspaceDensity(resolveWorkspaceDensity(nextViewport));
      setWorkspaceViewportMode(resolveWorkspaceViewportMode(nextViewport));
    };

    syncWorkspaceDensity();
    window.addEventListener("resize", syncWorkspaceDensity);
    return () => window.removeEventListener("resize", syncWorkspaceDensity);
  }, []);

  useEffect(() => {
    if (state.selectedSlug === resolvedToolSlug) {
      return;
    }
    setSelectedSlug(resolvedToolSlug);
  }, [resolvedToolSlug, setSelectedSlug, state.selectedSlug]);

  useEffect(() => {
    if (!resolvedToolSlug || toolDetailBySlug[resolvedToolSlug] || requestedToolDetailsRef.current.has(resolvedToolSlug)) {
      return;
    }

    requestedToolDetailsRef.current.add(resolvedToolSlug);
    let cancelled = false;
    void fetchCapabilityDetailOrNull(resolvedToolSlug, locale).then((detail) => {
      if (cancelled || !detail) {
        return;
      }
      setToolDetailBySlug((previous) => (previous[resolvedToolSlug] ? previous : { ...previous, [resolvedToolSlug]: detail }));
    });

    return () => {
      cancelled = true;
    };
  }, [locale, resolvedToolSlug, toolDetailBySlug]);

  useEffect(() => {
    if (capabilityParam === resolvedToolSlug && !toolParam) {
      return;
    }
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("capability", resolvedToolSlug);
    nextParams.delete("tool");
    const nextUrl = `${pathname}?${nextParams.toString()}`;
    router.replace(nextUrl, { scroll: false });
  }, [capabilityParam, pathname, resolvedToolSlug, router, searchParams, toolParam]);

  useEffect(() => {
    const previousGridOpacity = document.body.style.getPropertyValue("--v0-grid-opacity");
    const previousNoiseOpacity = document.body.style.getPropertyValue("--v0-noise-opacity");

    document.body.classList.add("workspace-active");
    document.body.style.setProperty("--v0-grid-opacity", "0");
    document.body.style.setProperty("--v0-noise-opacity", "0");

    return () => {
      document.body.classList.remove("workspace-active");
      if (previousGridOpacity) {
        document.body.style.setProperty("--v0-grid-opacity", previousGridOpacity);
      } else {
        document.body.style.removeProperty("--v0-grid-opacity");
      }
      if (previousNoiseOpacity) {
        document.body.style.setProperty("--v0-noise-opacity", previousNoiseOpacity);
      } else {
        document.body.style.removeProperty("--v0-noise-opacity");
      }
    };
  }, []);

  const selectedTool = resolvedToolSlug ? toolDetailBySlug[resolvedToolSlug] ?? null : null;
  const selectedToolSummary = capabilities.find((capability) => capability.slug === resolvedToolSlug) ?? null;
  const sessionState = resolveToolSession({
    slug: resolvedToolSlug,
    defaultOptionValue: selectedDefaultOptionValue,
  });

  const handleSelectTool = useCallback(
    (nextToolSlug: string) => {
      const nextParams = new URLSearchParams(searchParams.toString());
      /**
       * 工作台内部切模式时必须直接写入 `capability`，不能再复用 legacy `tool`
       * 参数；否则 URL 同时带着旧 `capability` 时，解析优先级会把点击结果吞掉。
       *
       * `tool` 现在只保留给外部旧入口、SEO 详情页和历史链接做兼容映射。
       */
      nextParams.set("capability", nextToolSlug);
      nextParams.delete("tool");
      const nextUrl = `${pathname}?${nextParams.toString()}`;
      router.replace(nextUrl, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const handleSelectMode = useCallback(
    (mode: WorkspaceMode) => {
      handleSelectTool(DEFAULT_CAPABILITY_BY_MODE[mode]);
    },
    [handleSelectTool],
  );

  const handlePromptChange = useCallback(
    (value: string) => {
      updateToolSession(resolvedToolSlug, (previous) => ({ ...previous, prompt: value }), selectedDefaultOptionValue);
    },
    [resolvedToolSlug, selectedDefaultOptionValue, updateToolSession],
  );

  const handleOptionChange = useCallback(
    (value: string) => {
      updateToolSession(resolvedToolSlug, (previous) => ({ ...previous, optionValue: value }), selectedDefaultOptionValue);
    },
    [resolvedToolSlug, selectedDefaultOptionValue, updateToolSession],
  );

  const handleBackgroundOptionsChange = useCallback(
    (value: BackgroundRemoverOptions) => {
      updateToolSession(
        resolvedToolSlug,
        (previous) => ({ ...previous, backgroundRemoverOptions: value }),
        selectedDefaultOptionValue,
      );
    },
    [resolvedToolSlug, selectedDefaultOptionValue, updateToolSession],
  );

  const handleMaskChange = useCallback(
    (mask: MagicEraserMaskDefinition) => {
      updateToolSession(resolvedToolSlug, (previous) => ({ ...previous, magicEraserMask: mask }), selectedDefaultOptionValue);
    },
    [resolvedToolSlug, selectedDefaultOptionValue, updateToolSession],
  );

  const handleExecutionStateChange = useCallback(
    (executionState: ToolExecutionSnapshot) => {
      updateToolSession(resolvedToolSlug, (previous) => ({ ...previous, executionState }), selectedDefaultOptionValue);
    },
    [resolvedToolSlug, selectedDefaultOptionValue, updateToolSession],
  );

  const handleCreateNewTask = useCallback(() => {
    setSharedInputAsset(null);
    updateToolSession(
      resolvedToolSlug,
      (previous) => ({
        ...previous,
        prompt: "",
        executionState: null,
      }),
      selectedDefaultOptionValue,
    );
  }, [resolvedToolSlug, selectedDefaultOptionValue, setSharedInputAsset, updateToolSession]);

  const versions = useMemo<WorkspaceVersionItem[]>(() => {
    const items: WorkspaceVersionItem[] = [];
    const outputThumb = sessionState?.executionState?.outputAssets?.[0]?.url ?? null;
    const inputThumb = state.sharedInputAsset?.url ?? null;

    if (!outputThumb && !inputThumb) {
      return demoVersions;
    }

    if (outputThumb) {
      items.push({
        id: "v-current",
        title: "v4",
        timeLabel: "Current",
        thumbnailUrl: outputThumb,
        current: true,
      });
    }

    if (inputThumb) {
      items.push({
        id: "v-input",
        title: outputThumb ? "v3" : "v1",
        timeLabel: outputThumb ? "8m ago" : "Input",
        thumbnailUrl: inputThumb,
      });
    }

    versionPlaceholderThumbs.forEach((thumb, index) => {
      if (items.length >= 4) {
        return;
      }
      items.push({
        id: `placeholder-${index}`,
        title: `v${Math.max(1, 3 - index)}`,
        timeLabel: `${16 + index * 8}m ago`,
        thumbnailUrl: thumb,
      });
    });

    return items.slice(0, 4);
  }, [sessionState?.executionState?.outputAssets, state.sharedInputAsset]);

  return (
    <div
      className="figma-workspace-root h-full w-full min-h-0 bg-[color:var(--v0-bg)] text-[color:var(--v0-text)]"
      style={FIGMA_WORKSPACE_THEME_STYLE}
    >
      <Header
        locale={locale}
        modeLabel={selectedMode === "generate" ? "Generate" : selectedMode === "repair" ? "Repair" : "Edit"}
        presetLabel={selectedPresetLabel}
        presetOptions={PRESETS_BY_MODE[selectedMode]}
        onSelectPreset={handleSelectTool}
        onCreateNewTask={handleCreateNewTask}
      />

      <div
        className={[
          "h-[calc(100dvh-68px)] min-h-0 overflow-hidden",
          workspaceViewportMode === "desktop" ? "grid" : "flex flex-col",
        ].join(" ")}
        style={workspaceViewportMode === "desktop" ? WORKSPACE_SHELL_GRID_STYLE : undefined}
      >
        <Sidebar
          density={workspaceDensity}
          viewportMode={workspaceViewportMode}
          selectedMode={selectedMode}
          onSelectMode={handleSelectMode}
          versions={versions}
        />

        <main data-testid="unified-workspace-main" className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[color:var(--v0-bg)]">
          {selectedTool ? (
            <WorkspaceExecutionPanel
              locale={locale}
              density={workspaceDensity}
              viewportMode={workspaceViewportMode}
              tool={selectedTool}
              displayTitle={selectedToolSummary?.name ?? selectedTool.name}
              inputAsset={state.sharedInputAsset}
              onInputAssetChange={(asset: ToolAssetInput | null) => setSharedInputAsset(asset)}
              prompt={sessionState?.prompt ?? ""}
              onPromptChange={handlePromptChange}
              optionValue={sessionState?.optionValue ?? selectedDefaultOptionValue}
              onOptionChange={handleOptionChange}
              backgroundRemoverOptions={sessionState?.backgroundRemoverOptions}
              onBackgroundRemoverOptionsChange={handleBackgroundOptionsChange}
              magicEraserMask={sessionState?.magicEraserMask}
              onMaskChange={handleMaskChange}
              initialExecutionState={sessionState?.executionState ?? null}
              onExecutionStateChange={handleExecutionStateChange}
            />
          ) : null}

          {workspaceDensity === "regular" && workspaceViewportMode === "desktop" ? (
            <div className="border-t border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.7)] px-8 py-4 text-center text-[13px] text-[color:var(--v0-text-2)]">
              Right panel adapts slightly based on the selected mode (Generate, Edit, Masked Edit, Compose). Core structure remains the same.
            </div>
          ) : null}

        </main>
      </div>
    </div>
  );
}
