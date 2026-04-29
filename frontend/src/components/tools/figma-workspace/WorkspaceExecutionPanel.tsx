"use client";

import { type ChangeEvent, type CSSProperties, type SetStateAction, useEffect, useMemo, useRef, useState } from "react";

import { DEFAULT_BACKGROUND_REMOVER_OPTIONS } from "@/config/workspace";
import { getLocaleMessages } from "@/config/marketing";
import { useToolExecution, type ToolExecutionSnapshot } from "@/hooks/use-tool-execution";
import {
  createEmptyMagicEraserMask,
  createMagicEraserMaskAsset,
  hasMagicEraserMask,
} from "@/lib/magic-eraser-mask";
import { getToolWorkspaceCopy } from "@/lib/tool-workspace";
import type { CapabilityDetail, ToolAssetInput } from "@/types/contracts";
import type { MagicEraserMaskDefinition } from "@/types/magic-eraser-mask";
import type { Locale } from "@/types/marketing";
import type { BackgroundRemoverOptions } from "@/types/workspace";

import { buildToolOptionsPayload } from "../execution-panel-payload";
import { getWorkspaceLayoutProfile } from "./layout-profile";
import type { WorkspaceDensity, WorkspaceViewportMode } from "./Sidebar";
import { WorkspaceCanvasSection } from "./WorkspaceCanvasSection";
import { WorkspaceInputsCard } from "./WorkspaceInputsCard";
import { WorkspacePromptCard } from "./WorkspacePromptCard";
import { WorkspaceRunSettingsCard } from "./WorkspaceRunSettingsCard";

interface WorkspaceExecutionPanelProps {
  density: WorkspaceDensity;
  viewportMode: WorkspaceViewportMode;
  locale: Locale;
  tool: CapabilityDetail;
  displayTitle?: string;
  inputAsset?: ToolAssetInput | null;
  onInputAssetChange?: (asset: ToolAssetInput | null) => void;
  prompt?: string;
  onPromptChange?: (value: string) => void;
  optionValue?: string;
  onOptionChange?: (value: string) => void;
  backgroundRemoverOptions?: BackgroundRemoverOptions;
  onBackgroundRemoverOptionsChange?: (value: BackgroundRemoverOptions) => void;
  magicEraserMask?: MagicEraserMaskDefinition;
  onMaskChange?: (mask: MagicEraserMaskDefinition) => void;
  initialExecutionState?: ToolExecutionSnapshot | null;
  onOutputReady?: (state: ToolExecutionSnapshot) => void;
  onExecutionStateChange?: (state: ToolExecutionSnapshot) => void;
}

interface PreviewThumbAsset {
  url: string;
  filename?: string;
  objectPosition?: string;
}

const sampleReferenceAssets = [
  "/v0/professional-headshot-1.png",
  "/v0/scenic-alpine-lake.jpg",
  "/v0/scenic-forest-mist.jpg",
  "/v0/scenic-desert-dunes.jpg",
] as const;

const DEMO_CANVAS_IMAGE = "/workspace-demo/canvas-product.png";
const DEMO_BAG_THUMB = "/workspace-demo/bag-thumb.png";
const DEMO_VASE_THUMB = "/workspace-demo/vase-thumb.png";
const DEMO_STONE_THUMB = "/workspace-demo/stone-thumb.png";
const DEMO_FABRIC_THUMB = "/workspace-demo/fabric-thumb.png";
const DEMO_ZIPPER_THUMB = "/workspace-demo/zipper-thumb.png";
const DEMO_PROMPT = "Change the background to a warm stone setting with soft natural light.";
const DEMO_NEGATIVE_PROMPT = "";

const demoReferenceThumbs: PreviewThumbAsset[] = [
  { url: DEMO_VASE_THUMB, filename: "reference-vase.jpg" },
  { url: DEMO_STONE_THUMB, filename: "reference-stone.jpg" },
  { url: DEMO_FABRIC_THUMB, filename: "reference-fabric.jpg" },
  { url: DEMO_ZIPPER_THUMB, filename: "reference-zipper.jpg" },
];

const EXECUTION_PANEL_GRID_STYLE: CSSProperties = {
  gridTemplateColumns: "minmax(0, 964fr) minmax(272px, 348fr)",
};

async function fileToAsset(file: File): Promise<ToolAssetInput> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("failed to read file"));
    };
    reader.onerror = () => reject(new Error("failed to read file"));
    reader.readAsDataURL(file);
  });

  const dimensions = await new Promise<{ width?: number; height?: number }>((resolve) => {
    const image = new window.Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve({});
    image.src = dataUrl;
  });

  return {
    url: dataUrl,
    mime_type: file.type || undefined,
    filename: file.name,
    size_bytes: file.size,
    width: dimensions.width,
    height: dimensions.height,
  };
}


function resolveSizeValue(value: string): string {
  const normalized = value.toLowerCase();
  if (normalized.includes("16:9")) {
    return "1536x864";
  }
  if (normalized.includes("4:5")) {
    return "1024x1280";
  }
  if (normalized.includes("9:16")) {
    return "864x1536";
  }
  if (normalized.includes("1:1") || normalized.includes("square")) {
    return "1024x1024";
  }
  return "1536x1024";
}

export function WorkspaceExecutionPanel({
  density,
  viewportMode,
  locale,
  tool,
  displayTitle,
  inputAsset: controlledInputAsset,
  onInputAssetChange,
  prompt: controlledPrompt,
  onPromptChange,
  optionValue: controlledOptionValue,
  onOptionChange,
  backgroundRemoverOptions: controlledBackgroundRemoverOptions,
  magicEraserMask: controlledMask,
  onMaskChange,
  initialExecutionState,
  onOutputReady,
  onExecutionStateChange,
}: WorkspaceExecutionPanelProps) {
  const isDesktopViewport = viewportMode === "desktop";
  const isStackedViewport = viewportMode === "stacked";
  const isMobileViewport = viewportMode === "mobile";
  const isCondensed = density !== "regular";
  const isCompact = density === "compact";
  const isCompactDesktop = isDesktopViewport && isCompact;
  const useCompactUi = isCompact || isStackedViewport || isMobileViewport;
  const layoutProfile = getWorkspaceLayoutProfile(density);
  const messages = getLocaleMessages(locale);
  const workspace = getToolWorkspaceCopy(locale, tool.slug);
  const hiddenPrimaryInputRef = useRef<HTMLInputElement | null>(null);
  const hiddenReferenceInputRef = useRef<HTMLInputElement | null>(null);
  const hiddenMaskInputRef = useRef<HTMLInputElement | null>(null);

  const [internalPrompt, setInternalPrompt] = useState("");
  const [internalInputAsset, setInternalInputAsset] = useState<ToolAssetInput | null>(null);
  const [internalOptionValue, setInternalOptionValue] = useState(workspace.option?.defaultValue ?? "");
  const [internalBackgroundOptions] = useState<BackgroundRemoverOptions>({
    ...DEFAULT_BACKGROUND_REMOVER_OPTIONS,
  });
  const [internalMask, setInternalMask] = useState<MagicEraserMaskDefinition>(createEmptyMagicEraserMask());
  const [negativePrompt, setNegativePrompt] = useState("");
  const [quality, setQuality] = useState<"draft" | "standard" | "high">("standard");
  const [sizeValue, setSizeValue] = useState("1024 × 1024 (Square)");
  const [formatValue, setFormatValue] = useState("PNG");
  const [compressionValue, setCompressionValue] = useState(80);
  const [referenceAssets, setReferenceAssets] = useState<ToolAssetInput[]>([]);
  const [uploadedMaskAsset, setUploadedMaskAsset] = useState<ToolAssetInput | null>(null);
  const [canvasView, setCanvasView] = useState<"before" | "after">("after");
  const [comparisonEnabled, setComparisonEnabled] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const prompt = controlledPrompt ?? internalPrompt;
  const inputAsset = controlledInputAsset ?? internalInputAsset;
  const optionValue = controlledOptionValue ?? internalOptionValue;
  const backgroundOptions = controlledBackgroundRemoverOptions ?? internalBackgroundOptions;
  const magicMask = controlledMask ?? internalMask;
  const modeHint = tool.slug === "repair" ? "Repair" : tool.slug === "generate" ? "Generate" : "Edit";

  const execution = useToolExecution(
    tool.slug,
    {
      loginRequired: messages.execution.messages.loginRequired,
      requestFailed: messages.execution.messages.requestFailed,
      parseError: messages.execution.messages.parseError,
    },
    locale,
    {
      initialState: initialExecutionState,
      onStateChange: onExecutionStateChange,
    },
  );

  const primaryOutput = execution.outputAssets[0] ?? null;
  const canCompare = Boolean(inputAsset && primaryOutput);
  const showDemoState = !inputAsset && !primaryOutput && !execution.isStreaming && !execution.error;
  const promptValue = prompt || (showDemoState ? DEMO_PROMPT : "");
  const negativePromptValue = negativePrompt || (showDemoState ? DEMO_NEGATIVE_PROMPT : "");
  const canvasHeight =
    isMobileViewport ? 156 : isStackedViewport ? 176 : layoutProfile.canvasHeight;
  const referenceCardSize =
    isMobileViewport ? 52 : isStackedViewport ? 56 : layoutProfile.referenceCardSize;
  const addReferenceCardWidth =
    isMobileViewport ? 78 : isStackedViewport ? 84 : layoutProfile.addReferenceCardWidth;
  const addMoreCardSize =
    isMobileViewport ? 52 : isStackedViewport ? 56 : layoutProfile.addMoreCardSize;
  const promptHeight = isMobileViewport ? 88 : isStackedViewport ? 84 : layoutProfile.promptHeight;
  const negativePromptHeight = isMobileViewport ? 48 : isStackedViewport ? 54 : layoutProfile.negativePromptHeight;
  const showAdvancedPromptFields = !isStackedViewport && !isMobileViewport;
  const showCanvasActions = !isStackedViewport && !isMobileViewport;
  const useSimplifiedRunControls = isStackedViewport || isMobileViewport;
  const canvasAsset = comparisonEnabled
    ? canvasView === "before"
      ? inputAsset
      : primaryOutput
    : primaryOutput ?? inputAsset;

  const displayedReferences = useMemo<PreviewThumbAsset[]>(() => {
    if (referenceAssets.length > 0) {
      return referenceAssets.slice(0, isStackedViewport || isMobileViewport ? 3 : 4);
    }
    if (showDemoState) {
      return [...demoReferenceThumbs].slice(0, isStackedViewport || isMobileViewport ? 3 : 4);
    }
    return sampleReferenceAssets.slice(0, isStackedViewport || isMobileViewport ? 3 : 4).map((src, index) => ({
      url: src,
      filename: `reference-${index + 1}.jpg`,
    }));
  }, [isMobileViewport, isStackedViewport, referenceAssets, showDemoState]);

  const setPromptValue = (value: string) => {
    if (onPromptChange) {
      onPromptChange(value);
      return;
    }
    setInternalPrompt(value);
  };

  const setInputAssetValue = (asset: ToolAssetInput | null) => {
    if (onInputAssetChange) {
      onInputAssetChange(asset);
      return;
    }
    setInternalInputAsset(asset);
  };

  const setOptionValueState = (value: string) => {
    if (onOptionChange) {
      onOptionChange(value);
      return;
    }
    setInternalOptionValue(value);
  };

  const setMaskValue = (value: MagicEraserMaskDefinition) => {
    if (onMaskChange) {
      onMaskChange(value);
      return;
    }
    setInternalMask(value);
  };

  const setMaskEditorValue = (value: SetStateAction<MagicEraserMaskDefinition>) => {
    const nextValue = typeof value === "function" ? value(magicMask) : value;
    setMaskValue(nextValue);
  };

  const handlePrimaryUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    try {
      setFileError(null);
      const asset = await fileToAsset(file);
      setInputAssetValue(asset);
      if (!primaryOutput) {
        setCanvasView("before");
      }
    } catch {
      setFileError("Failed to read the uploaded image.");
    }
  };

  const handleReferenceUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) {
      return;
    }
    try {
      setFileError(null);
      const assets = await Promise.all(files.slice(0, 4).map((file) => fileToAsset(file)));
      setReferenceAssets(assets);
    } catch {
      setFileError("Failed to read the uploaded reference.");
    }
  };

  const handleMaskUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    try {
      setFileError(null);
      setUploadedMaskAsset(await fileToAsset(file));
    } catch {
      setFileError("Failed to read the uploaded mask.");
    }
  };

  const handleRun = async () => {
    if (tool.slug !== "generate" && !inputAsset) {
      setFileError("Upload a primary image before running the task.");
      return;
    }

    const toolOptions = buildToolOptionsPayload({
      toolSlug: tool.slug,
      workspace,
      optionValue,
      backgroundRemoverOptions: backgroundOptions,
    });

    const maskAsset =
      tool.slug === "repair" && inputAsset
        ? hasMagicEraserMask(magicMask)
          ? (await createMagicEraserMaskAsset(inputAsset, magicMask)) ?? undefined
          : uploadedMaskAsset ?? undefined
        : undefined;

    await execution.execute({
      prompt: prompt || undefined,
      negative_prompt: negativePrompt || undefined,
      input_asset: inputAsset ?? referenceAssets[0] ?? undefined,
      mask_asset: maskAsset,
      reference_assets: referenceAssets,
      tool_options: {
        ...toolOptions,
        quality,
        size: resolveSizeValue(sizeValue),
        format: formatValue.toLowerCase(),
      },
    });

    setCanvasView("after");
    setComparisonEnabled(Boolean(inputAsset));
  };

  const statusLabel = execution.error ? "Failed" : execution.isStreaming ? "Generating" : primaryOutput ? "Ready" : "Ready";
  const shellLayoutMode = isMobileViewport ? "mobile" : isStackedViewport ? "stacked" : isCompactDesktop ? "desktop-compact" : "desktop";

  useEffect(() => {
    if (primaryOutput && onOutputReady) {
      onOutputReady(execution);
    }
  }, [execution, onOutputReady, primaryOutput]);

  return (
    <div
      data-testid="figma-workspace-execution-panel"
      data-workspace-layout={shellLayoutMode}
      className={[
        "min-h-0 flex-1 overflow-hidden bg-[color:var(--v0-bg)]",
        isMobileViewport
          ? "flex flex-col overflow-y-auto"
          : isStackedViewport
            ? "grid grid-rows-[minmax(0,352px)_minmax(0,1fr)]"
            : isCompactDesktop
              ? "grid grid-rows-[minmax(0,392px)_minmax(0,1fr)]"
              : "grid",
      ].join(" ")}
      style={isDesktopViewport && !isCompactDesktop ? EXECUTION_PANEL_GRID_STYLE : undefined}
    >
      <WorkspaceCanvasSection
        displayTitle={displayTitle}
        toolName={tool.name}
        modeHint={modeHint}
        canvasView={canvasView}
        showDemoState={showDemoState}
        useCompactUi={useCompactUi}
        isCondensed={isCondensed}
        canvasHeight={canvasHeight}
        referenceCardSize={referenceCardSize}
        addReferenceCardWidth={addReferenceCardWidth}
        addMoreCardSize={addMoreCardSize}
        canvasAsset={canvasAsset}
        primaryOutput={primaryOutput}
        displayedReferences={displayedReferences}
        canCompare={canCompare}
        demoCanvasImage={DEMO_CANVAS_IMAGE}
        onCanvasViewChange={setCanvasView}
        onComparisonToggle={() => setComparisonEnabled((value) => !value)}
        onPrimaryUploadClick={() => hiddenPrimaryInputRef.current?.click()}
        onReferenceUploadClick={() => hiddenReferenceInputRef.current?.click()}
        onUseOutputAsInput={() => {
          if (primaryOutput) {
            setInputAssetValue(primaryOutput);
          }
        }}
      />

      <aside
        data-testid="workspace-params-panel"
        className={[
          "min-w-0 px-[clamp(16px,1.4vw,20px)] max-[1360px]:px-4",
          isMobileViewport
            ? "flex flex-col gap-3 overflow-visible border-t border-[rgba(15,23,42,0.08)] py-3"
            : isStackedViewport
              ? "grid grid-cols-[0.84fr_1.02fr_1.14fr] gap-3 overflow-hidden border-t border-[rgba(15,23,42,0.08)] py-3"
              : isCompactDesktop
                ? "grid grid-cols-[1fr_1.08fr_1.02fr] gap-3 overflow-hidden border-t border-[rgba(15,23,42,0.08)] py-2.5"
                : isCondensed
                  ? "flex flex-col gap-3 overflow-hidden border-l border-[rgba(15,23,42,0.08)] py-3"
                  : "flex flex-col gap-4 overflow-hidden border-l border-[rgba(15,23,42,0.08)] py-4",
        ].join(" ")}
      >
        <WorkspaceInputsCard
          compact={useCompactUi}
          className={isStackedViewport || isCompactDesktop ? "h-full min-h-0" : undefined}
          locale={locale}
          toolSlug={tool.slug}
          inputAsset={inputAsset}
          referenceAssets={referenceAssets}
          uploadedMaskAsset={uploadedMaskAsset}
          magicMask={magicMask}
          showDemoState={showDemoState}
          showDemoExtraThumbnails={showDemoState && !useCompactUi}
          demoBagThumb={DEMO_BAG_THUMB}
          demoVaseThumb={DEMO_VASE_THUMB}
          demoStoneThumb={DEMO_STONE_THUMB}
          demoFabricThumb={DEMO_FABRIC_THUMB}
          demoZipperThumb={DEMO_ZIPPER_THUMB}
          onPrimaryUploadClick={() => hiddenPrimaryInputRef.current?.click()}
          onReferenceUploadClick={() => hiddenReferenceInputRef.current?.click()}
          onMaskUploadClick={() => hiddenMaskInputRef.current?.click()}
          onMaskEditorChange={setMaskEditorValue}
        />

        <WorkspacePromptCard
          compact={useCompactUi}
          condensed={isCondensed}
          showAdvancedPromptFields={showAdvancedPromptFields}
          className={isStackedViewport || isCompactDesktop ? "h-full min-h-0" : undefined}
          workspace={workspace}
          promptValue={promptValue}
          promptHeight={promptHeight}
          negativePromptValue={negativePromptValue}
          negativePromptHeight={negativePromptHeight}
          onPromptChange={setPromptValue}
          onNegativePromptChange={setNegativePrompt}
        />

        <WorkspaceRunSettingsCard
          compact={useCompactUi}
          settingsGridCompact={layoutProfile.settingsGridCompact}
          useSimplifiedRunControls={useSimplifiedRunControls}
          showCanvasActions={showCanvasActions}
          className={isStackedViewport || isCompactDesktop ? "h-full min-h-0" : undefined}
          workspace={workspace}
          optionValue={optionValue}
          quality={quality}
          sizeValue={sizeValue}
          formatValue={formatValue}
          compressionValue={compressionValue}
          statusLabel={statusLabel}
          latencyMs={execution.latencyMs}
          executionError={execution.error}
          isStreaming={execution.isStreaming}
          primaryOutput={primaryOutput}
          displayTitle={displayTitle}
          toolLabel={tool.name}
          toolSlug={tool.slug}
          onQualityChange={setQuality}
          onSizeChange={setSizeValue}
          onFormatChange={setFormatValue}
          onCompressionChange={setCompressionValue}
          onOptionValueChange={setOptionValueState}
          onRun={() => {
            void handleRun();
          }}
        />

        {fileError || execution.error ? (
          <div className="rounded-[18px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{fileError ?? execution.error}</div>
        ) : null}

        <input ref={hiddenPrimaryInputRef} type="file" accept="image/*" className="hidden" onChange={(event) => void handlePrimaryUpload(event)} />
        <input ref={hiddenReferenceInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(event) => void handleReferenceUpload(event)} />
        <input ref={hiddenMaskInputRef} type="file" accept="image/*" className="hidden" onChange={(event) => void handleMaskUpload(event)} />
      </aside>
    </div>
  );
}
