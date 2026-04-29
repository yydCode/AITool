"use client";

import Image, { type ImageLoaderProps } from "next/image";
import {
  ArrowLeftRight,
  Download,
  ImagePlus,
  Info,
  LoaderCircle,
  Plus,
  Upload,
} from "lucide-react";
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
import type { ToolAssetInput, ToolDetail } from "@/types/contracts";
import type { MagicEraserMaskDefinition } from "@/types/magic-eraser-mask";
import type { Locale } from "@/types/marketing";
import type { BackgroundRemoverOptions } from "@/types/workspace";

import { buildToolOptionsPayload } from "./execution-panel-payload";
import { MagicEraserMaskEditor } from "./magic-eraser-mask-editor";
import type { WorkspaceDensity } from "./figma-workspace/Sidebar";

interface ToolExecutionPanelProps {
  density: WorkspaceDensity;
  locale: Locale;
  tool: ToolDetail;
  displayTitle?: string;
  displayDescription?: string;
  categoryValue?: string;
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

function passthroughLoader({ src }: ImageLoaderProps) {
  return src;
}

export { buildToolOptionsPayload } from "./execution-panel-payload";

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

function formatAssetSummary(asset: ToolAssetInput | null): string {
  if (!asset) {
    return "(optional)";
  }

  const parts = [asset.filename ?? "image"];
  if (asset.width && asset.height) {
    parts.push(`${asset.width} × ${asset.height}`);
  }
  return parts.join(" · ");
}

function runLabelByToolSlug(toolSlug: string): string {
  if (toolSlug === "magic-eraser") {
    return "Apply Edit";
  }
  if (toolSlug === "change-background") {
    return "Generate Scene";
  }
  if (toolSlug === "image-upscaler") {
    return "Run Enhancement";
  }
  return "Run";
}

export function ToolExecutionPanel({
  density,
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
}: ToolExecutionPanelProps) {
  const isCondensed = density !== "regular";
  const isCompact = density === "compact";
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
  const modeHint =
    tool.slug === "magic-eraser"
      ? "Masked Edit"
      : tool.slug === "change-background"
        ? "Compose"
        : tool.slug === "image-upscaler"
          ? "Generate"
          : "Edit";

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
  const canvasAsset = comparisonEnabled
    ? canvasView === "before"
      ? inputAsset
      : primaryOutput
    : primaryOutput ?? inputAsset;

  const displayedReferences = useMemo<PreviewThumbAsset[]>(() => {
    if (referenceAssets.length > 0) {
      return referenceAssets.slice(0, 4);
    }
    if (showDemoState) {
      return [...demoReferenceThumbs];
    }
    return sampleReferenceAssets.map((src, index) => ({
      url: src,
      filename: `reference-${index + 1}.jpg`,
    }));
  }, [referenceAssets, showDemoState]);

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
    if (!inputAsset) {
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
      tool.slug === "magic-eraser"
        ? hasMagicEraserMask(magicMask)
          ? (await createMagicEraserMaskAsset(inputAsset, magicMask)) ?? undefined
          : uploadedMaskAsset ?? undefined
        : undefined;

    await execution.execute({
      prompt: prompt || undefined,
      negative_prompt: negativePrompt || undefined,
      input_asset: inputAsset,
      mask_asset: maskAsset,
      tool_options: {
        ...toolOptions,
        quality,
        format: formatValue.toLowerCase(),
      },
    });

    setCanvasView("after");
    setComparisonEnabled(Boolean(inputAsset));
  };

  const runLabel = execution.isStreaming ? "Running..." : runLabelByToolSlug(tool.slug);
  const statusLabel = execution.error ? "Failed" : execution.isStreaming ? "Generating" : primaryOutput ? "Ready" : "Ready";

  useEffect(() => {
    if (primaryOutput && onOutputReady) {
      onOutputReady(execution);
    }
  }, [execution, onOutputReady, primaryOutput]);

  return (
    <div
      className={[
        "min-h-0 flex-1 overflow-hidden bg-[color:var(--v0-bg)]",
        isCompact ? "flex flex-col" : "grid",
      ].join(" ")}
      style={isCompact ? undefined : EXECUTION_PANEL_GRID_STYLE}
    >
      <section className={["flex min-h-0 flex-1 flex-col px-[clamp(16px,1.4vw,20px)] max-[1360px]:px-4", isCompact ? "py-2.5" : isCondensed ? "py-3" : "py-4"].join(" ")}>
        <div className={["rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.72)] shadow-[0_28px_60px_-44px_rgba(15,23,42,0.2)] max-[1360px]:rounded-[24px] max-[1360px]:px-3.5", isCompact ? "px-3 py-3" : isCondensed ? "px-3.5 py-3" : "px-4 py-4"].join(" ")}>
          <div className={["flex items-center justify-between gap-3", isCompact ? "mb-2.5" : "mb-4 max-[1360px]:mb-3"].join(" ")}>
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[color:var(--v0-text-2)]">Canvas</p>
              <p className="mt-1 text-[14px] text-[color:var(--v0-text-2)]">{displayTitle ?? tool.name} · {modeHint}</p>
            </div>

            <div className="flex shrink-0 items-center gap-[clamp(8px,0.8vw,12px)]">
              <div className="inline-flex h-10 rounded-[14px] border border-[rgba(15,23,42,0.08)] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setCanvasView("before")}
                  className={[
                    "flex h-8 min-w-[72px] items-center justify-center rounded-[11px] px-5 text-sm transition-colors",
                    canvasView === "before" ? "bg-[rgba(15,23,42,0.08)] text-[color:var(--v0-text)]" : "text-[color:var(--v0-text-2)]",
                  ].join(" ")}
                >
                  Before
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasView("after")}
                  style={canvasView === "after" ? { color: "#ffffff" } : undefined}
                  className={[
                    "flex h-8 min-w-[72px] items-center justify-center rounded-[11px] px-5 text-sm transition-colors",
                    canvasView === "after" ? "bg-[#2f3742] text-[#ffffff]" : "text-[color:var(--v0-text-2)]",
                  ].join(" ")}
                >
                  After
                </button>
              </div>

              <button
                type="button"
                onClick={() => setComparisonEnabled((value) => !value)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-[rgba(15,23,42,0.08)] bg-white text-[color:var(--v0-text-2)]"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[24px] bg-[#efe9df] max-[1360px]:rounded-[20px]">
            <div
              className="relative aspect-[876/575] w-full"
              style={{
                height: isCompact ? 190 : isCondensed ? 470 : 575,
                maxHeight: isCompact ? 190 : isCondensed ? 470 : 575,
              }}
            >
              {canvasAsset ? (
                <Image
                  loader={passthroughLoader}
                  unoptimized
                  src={canvasAsset.url}
                  alt="Canvas preview"
                  fill
                  sizes="(max-width: 1536px) 60vw, 900px"
                  className="object-cover"
                />
              ) : showDemoState ? (
                <Image
                  loader={passthroughLoader}
                  unoptimized
                  src={DEMO_CANVAS_IMAGE}
                  alt="Workspace demo preview"
                  fill
                  sizes="(max-width: 1536px) 60vw, 900px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(180deg,#f2ede5_0%,#ece5db_100%)]">
                  <button
                    type="button"
                    onClick={() => hiddenPrimaryInputRef.current?.click()}
                    className="group flex w-full max-w-[420px] flex-col items-center justify-center rounded-[28px] border border-dashed border-[rgba(15,23,42,0.14)] bg-[rgba(255,255,255,0.58)] px-8 py-16 transition-colors hover:bg-white"
                  >
                    <div className="grid h-16 w-16 place-items-center rounded-full bg-[rgba(15,23,42,0.05)] text-[color:var(--v0-text-2)]">
                      <Upload className="h-7 w-7" />
                    </div>
                    <p className="mt-6 text-2xl font-semibold tracking-[-0.03em] text-[color:var(--v0-text)]">Upload image to start</p>
                    <p className="mt-2 text-sm text-[color:var(--v0-text-3)]">JPG, PNG, WEBP up to 10MB</p>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className={isCompact ? "mt-2.5" : "mt-4 max-[1360px]:mt-3"}>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[color:var(--v0-text-2)]">References <span className="normal-case font-normal text-[color:var(--v0-text-3)]">(optional)</span></p>
            <div className={["mt-3 flex overflow-hidden pb-1", isCompact ? "gap-2.5" : "gap-[clamp(12px,1vw,16px)] max-[1360px]:gap-3"].join(" ")}>
              <button
                type="button"
                onClick={() => hiddenReferenceInputRef.current?.click()}
                className={[
                  "flex shrink-0 flex-col items-center justify-center border border-dashed border-[rgba(15,23,42,0.16)] bg-[rgba(255,255,255,0.55)] text-[color:var(--v0-text-3)]",
                  isCompact ? "h-[64px] w-[82px] rounded-[14px]" : isCondensed ? "h-[84px] w-[108px] rounded-[18px]" : "h-[92px] w-[120px] rounded-[20px]",
                ].join(" ")}
              >
                <Plus className="h-5 w-5" />
                <span className="mt-3 text-sm">Add reference</span>
              </button>

              {displayedReferences.map((asset, index) => (
                <div
                  key={`${asset.url}-${index}`}
                  className={[
                    "shrink-0 overflow-hidden border border-[rgba(15,23,42,0.08)] bg-white",
                    isCompact ? "h-[64px] w-[82px] rounded-[14px]" : isCondensed ? "h-[84px] w-[108px] rounded-[18px]" : "h-[92px] w-[120px] rounded-[20px]",
                  ].join(" ")}
                >
                  <Image
                    loader={passthroughLoader}
                    unoptimized
                    src={asset.url}
                    alt={asset.filename ?? `Reference ${index + 1}`}
                    width={120}
                    height={92}
                    className="h-full w-full object-cover"
                    style={"objectPosition" in asset && asset.objectPosition ? { objectPosition: asset.objectPosition } : undefined}
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() => hiddenReferenceInputRef.current?.click()}
                className={[
                  "flex shrink-0 items-center justify-center border border-dashed border-[rgba(15,23,42,0.12)] bg-[rgba(255,255,255,0.45)] text-[color:var(--v0-text-3)]",
                  isCompact ? "h-[64px] w-[64px] rounded-[14px]" : isCondensed ? "h-[84px] w-[84px] rounded-[18px]" : "h-[92px] w-[92px] rounded-[20px]",
                ].join(" ")}
              >
                Add more
              </button>
            </div>
          </div>

          <div className={["flex flex-wrap items-center", isCompact ? "mt-2.5 gap-2" : "mt-5 gap-[clamp(12px,1vw,16px)] max-[1360px]:mt-4 max-[1360px]:gap-3"].join(" ")}>
            <ActionButton
              compact={isCompact}
              label="Download"
              icon={<Download className="h-4 w-4" />}
              href={primaryOutput?.url}
              download={primaryOutput?.filename ?? `${displayTitle ?? tool.name}-result.png`}
              disabled={!primaryOutput}
            />
            <ActionButton
              compact={isCompact}
              label="Use as next input"
              icon={<ImagePlus className="h-4 w-4" />}
              onClick={() => {
                if (primaryOutput) {
                  setInputAssetValue(primaryOutput);
                }
              }}
              disabled={!primaryOutput}
            />
            <ActionButton
              compact={isCompact}
              label="Compare"
              icon={<ArrowLeftRight className="h-4 w-4" />}
              onClick={() => setComparisonEnabled((value) => !value)}
              disabled={!canCompare}
            />
          </div>
        </div>
      </section>

      <aside
        data-testid="workspace-params-panel"
        className={[
          "min-w-0 overflow-hidden px-[clamp(16px,1.4vw,20px)] max-[1360px]:px-4",
          isCompact
            ? "grid grid-cols-3 gap-3 border-t border-[rgba(15,23,42,0.08)] py-2.5"
            : isCondensed
              ? "flex flex-col gap-3 border-l border-[rgba(15,23,42,0.08)] py-3"
              : "flex flex-col gap-4 border-l border-[rgba(15,23,42,0.08)] py-4",
        ].join(" ")}
      >
        <PanelCard
          compact={isCompact}
          title="Inputs"
          accessory={<Info className="h-4 w-4 text-[color:var(--v0-text-3)]" />}
          bodyClassName={isCompact ? "space-y-2.5" : "space-y-4"}
        >
          <InputRow
            compact={isCompact}
            label="Primary image"
            summary={formatAssetSummary(inputAsset)}
            buttonLabel={inputAsset ? "Change" : "Upload"}
            onClick={() => hiddenPrimaryInputRef.current?.click()}
            thumbnailUrl={inputAsset?.url ?? (showDemoState ? DEMO_BAG_THUMB : undefined)}
            thumbnailObjectPosition={undefined}
          />
          <InputRow
            compact={isCompact}
            label="References"
            summary={referenceAssets.length > 0 ? `${referenceAssets.length} selected` : "(optional)"}
            buttonLabel="Change"
            onClick={() => hiddenReferenceInputRef.current?.click()}
            thumbnailUrl={referenceAssets[0]?.url ?? (showDemoState ? DEMO_VASE_THUMB : undefined)}
            thumbnailObjectPosition={undefined}
            extraThumbnails={
              referenceAssets.length > 0
                ? referenceAssets.slice(1, 4).map((asset) => ({ url: asset.url }))
                : showDemoState && !isCompact
                  ? [
                      { url: DEMO_STONE_THUMB },
                      { url: DEMO_FABRIC_THUMB },
                      { url: DEMO_ZIPPER_THUMB },
                    ]
                  : []
            }
          />
          <InputRow
            compact={isCompact}
            label="Mask"
            summary={tool.slug === "magic-eraser" ? (hasMagicEraserMask(magicMask) || uploadedMaskAsset ? "Attached" : "(optional)") : "(optional)"}
            buttonLabel={tool.slug === "magic-eraser" ? "Upload" : "Optional"}
            onClick={() => hiddenMaskInputRef.current?.click()}
            thumbnailUrl={uploadedMaskAsset?.url}
          />

          {tool.slug === "magic-eraser" && inputAsset ? (
            <div className="mt-4 rounded-[20px] border border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.75)] p-3">
              <MagicEraserMaskEditor locale={locale} asset={inputAsset} value={magicMask} onChange={setMaskEditorValue} />
            </div>
          ) : null}
        </PanelCard>

        <PanelCard
          compact={isCompact}
          title="Prompt"
          accessory={<Info className="h-4 w-4 text-[color:var(--v0-text-3)]" />}
          bodyClassName={isCompact ? "space-y-2.5" : "space-y-4"}
        >
          <label className={isCompact ? "text-[13px] text-[color:var(--v0-text-2)]" : "text-sm text-[color:var(--v0-text-2)]"}>What do you want to create or change?</label>
          <textarea
            value={promptValue}
            onChange={(event) => setPromptValue(event.target.value)}
            placeholder={workspace.promptPlaceholder ?? "Describe the desired result..."}
            className={[
              "mt-3 w-full resize-none rounded-[16px] border border-[rgba(15,23,42,0.08)] bg-white text-[color:var(--v0-text)] outline-none placeholder:text-[color:var(--v0-text-3)]",
              isCompact
                ? "h-[58px] px-3 py-2 text-[13px] leading-[1.05rem]"
                : isCondensed
                  ? "h-[88px] px-4 py-3 text-[15px] leading-6"
                  : "min-h-[126px] px-4 py-3 text-[15px] leading-7",
            ].join(" ")}
          />
          <div className="mt-2 text-right text-xs text-[color:var(--v0-text-3)]">{promptValue.length} / 2000</div>

          <label className={["block text-[color:var(--v0-text-2)]", isCompact ? "mt-2 text-[13px]" : "mt-4 text-sm"].join(" ")}>
            Avoid / Negative <span className="text-[color:var(--v0-text-3)]">(optional)</span>
          </label>
          <textarea
            value={negativePromptValue}
            onChange={(event) => setNegativePrompt(event.target.value)}
            placeholder="Describe what to avoid..."
            className={[
              "mt-3 w-full resize-none rounded-[16px] border border-[rgba(15,23,42,0.08)] bg-white text-[color:var(--v0-text)] outline-none placeholder:text-[color:var(--v0-text-3)]",
              isCompact
                ? "h-[38px] px-3 py-2 text-[13px] leading-[1.05rem]"
                : isCondensed
                  ? "h-[56px] px-4 py-3 text-[15px] leading-6"
                  : "min-h-[82px] px-4 py-3 text-[15px] leading-7",
            ].join(" ")}
          />
          <div className="mt-2 text-right text-xs text-[color:var(--v0-text-3)]">{negativePromptValue.length} / 1000</div>
        </PanelCard>

        <PanelCard
          compact={isCompact}
          title="Run Settings"
          accessory={<Info className="h-4 w-4 text-[color:var(--v0-text-3)]" />}
          bodyClassName={isCompact ? "grid grid-cols-3 items-start gap-x-2.5 gap-y-2" : "space-y-4"}
        >
          <SettingsRow compact={isCompact} className={isCompact ? "col-span-1 min-w-0" : undefined} label="Quality">
            <SegmentedControl
              compact={isCompact}
              value={quality}
              options={[
                { value: "draft", label: "Draft" },
                { value: "standard", label: "Standard" },
                { value: "high", label: "High" },
              ]}
              onChange={(value) => setQuality(value as "draft" | "standard" | "high")}
            />
          </SettingsRow>

          <SettingsRow compact={isCompact} className={isCompact ? "col-span-2 min-w-0" : undefined} label="Size">
            <SelectField
              compact={isCompact}
              value={sizeValue}
              options={["1024 × 1024 (Square)", "1024 × 1536 (Portrait)", "1536 × 1024 (Landscape)"]}
              onChange={setSizeValue}
            />
          </SettingsRow>

          <SettingsRow compact={isCompact} className={isCompact ? "col-span-1 min-w-0" : undefined} label="Format">
            <SelectField compact={isCompact} value={formatValue} options={["PNG", "JPEG", "WebP"]} onChange={setFormatValue} />
          </SettingsRow>

          <SettingsRow compact={isCompact} className={isCompact ? "col-span-1 min-w-0" : undefined} label="Compression">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="40"
                max="100"
                value={compressionValue}
                onChange={(event) => setCompressionValue(Number(event.target.value))}
                className="h-2 flex-1 accent-[#2f3742]"
              />
              <span className="w-10 text-right text-sm text-[color:var(--v0-text-2)]">{compressionValue}%</span>
            </div>
          </SettingsRow>

          {workspace.option ? (
            <SettingsRow compact={isCompact} className={isCompact ? "col-span-1 min-w-0" : undefined} label={workspace.option.label}>
              <SegmentedControl
                compact={isCompact}
                value={optionValue}
                options={workspace.option.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
                onChange={setOptionValueState}
              />
            </SettingsRow>
          ) : null}

          <SettingsRow compact={isCompact} className={isCompact ? "col-span-2" : undefined} label="Status">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm text-[color:var(--v0-text-2)]">
                <span className={`h-2.5 w-2.5 rounded-full ${execution.error ? "bg-rose-500" : execution.isStreaming ? "bg-amber-500" : "bg-[#6d8968]"}`} />
                {statusLabel}
              </span>
              {execution.latencyMs !== null ? <span className="text-sm text-[color:var(--v0-text-3)]">{execution.latencyMs} ms</span> : null}
            </div>
          </SettingsRow>

          <button
            type="button"
            onClick={() => {
              void handleRun();
            }}
            disabled={execution.isStreaming}
            className={[
              "inline-flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-[#2f3742] text-base font-medium text-[#ffffff] shadow-[0_20px_40px_-24px_rgba(15,23,42,0.42)] transition-colors hover:bg-[#27303a] disabled:cursor-not-allowed disabled:opacity-70",
              isCompact ? "col-span-3 mt-1 h-9 text-[14px]" : "mt-4",
            ].join(" ")}
            style={{ color: "#ffffff" }}
          >
            {execution.isStreaming ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
            {runLabel}
          </button>
        </PanelCard>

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

function PanelCard({
  title,
  accessory,
  bodyClassName,
  compact = false,
  children,
}: {
  title: string;
  accessory?: React.ReactNode;
  bodyClassName?: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={[
        "rounded-[24px] border border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.78)] shadow-[0_20px_40px_-34px_rgba(15,23,42,0.18)] max-[1360px]:rounded-[20px]",
        compact ? "p-3" : "p-4 max-[1360px]:p-3.5",
      ].join(" ")}
    >
      <div className={[compact ? "mb-2.5" : "mb-4", "flex items-center justify-between"].join(" ")}>
        <h3 className="text-[15px] font-semibold uppercase tracking-[0.04em] text-[color:var(--v0-text)]">{title}</h3>
        {accessory}
      </div>
      <div className={bodyClassName ?? "space-y-4"}>{children}</div>
    </section>
  );
}

function InputRow({
  compact = false,
  label,
  summary,
  buttonLabel,
  onClick,
  thumbnailUrl,
  thumbnailObjectPosition,
  extraThumbnails = [],
}: {
  compact?: boolean;
  label: string;
  summary: string;
  buttonLabel: string;
  onClick: () => void;
  thumbnailUrl?: string | null;
  thumbnailObjectPosition?: string;
  extraThumbnails?: Array<{ url: string; objectPosition?: string }>;
}) {
  return (
    <div
      className={[
        "rounded-[18px] border border-[rgba(15,23,42,0.06)] bg-[rgba(255,255,255,0.62)] max-[1360px]:rounded-[16px]",
        compact ? "p-1.5" : "p-3 max-[1360px]:p-2.5",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <div className={["flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[rgba(15,23,42,0.05)]", compact ? "h-8 w-8" : "h-10 w-10"].join(" ")}>
          {thumbnailUrl ? (
            <Image
              loader={passthroughLoader}
              unoptimized
              src={thumbnailUrl}
              alt={label}
              width={compact ? 32 : 40}
              height={compact ? 32 : 40}
              className="h-full w-full object-cover"
              style={thumbnailObjectPosition ? { objectPosition: thumbnailObjectPosition } : undefined}
            />
          ) : (
            <Upload className="h-4 w-4 text-[color:var(--v0-text-3)]" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={compact ? "text-[13px] font-medium text-[color:var(--v0-text)]" : "text-sm font-medium text-[color:var(--v0-text)]"}>{label}</p>
              <p className="mt-1 text-xs text-[color:var(--v0-text-3)]">{summary}</p>
            </div>
            <button
              type="button"
              onClick={onClick}
              className={[
                "rounded-xl border border-[rgba(15,23,42,0.08)] bg-white text-[color:var(--v0-text-2)] transition-colors hover:bg-[rgba(15,23,42,0.04)]",
                compact ? "px-2 py-1 text-[12px]" : "px-3 py-2 text-sm",
              ].join(" ")}
            >
              {buttonLabel}
            </button>
          </div>
          {extraThumbnails.length > 0 ? (
            <div className="mt-3 flex items-center gap-2">
              {extraThumbnails.map((asset) => (
                <div
                  key={`${asset.url}-${asset.objectPosition ?? "center"}`}
                  className={["overflow-hidden rounded-lg bg-[rgba(15,23,42,0.05)]", compact ? "h-7 w-7" : "h-8 w-8"].join(" ")}
                >
                  <Image
                    loader={passthroughLoader}
                    unoptimized
                    src={asset.url}
                    alt=""
                    width={compact ? 28 : 32}
                    height={compact ? 28 : 32}
                    className="h-full w-full object-cover"
                    style={asset.objectPosition ? { objectPosition: asset.objectPosition } : undefined}
                  />
                </div>
              ))}
              <span className="rounded-lg bg-[rgba(15,23,42,0.06)] px-2 py-1 text-xs text-[color:var(--v0-text-3)]">+{Math.max(0, extraThumbnails.length)}</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SettingsRow({
  label,
  className,
  compact = false,
  children,
}: {
  label: string;
  className?: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <p className={[compact ? "mb-1 text-[11px]" : "mb-2 text-sm", "text-[color:var(--v0-text-2)]"].join(" ")}>{label}</p>
      {children}
    </div>
  );
}

function SegmentedControl({
  compact = false,
  value,
  options,
  onChange,
}: {
  compact?: boolean;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className={["grid grid-cols-3", compact ? "gap-1" : "gap-2 max-[1360px]:gap-1.5"].join(" ")}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={[
            compact ? "rounded-[10px] px-1.5 py-1 text-[11px] transition-colors" : "rounded-[12px] px-3 py-2 text-sm transition-colors",
            value === option.value ? "bg-[#f0f1f2] text-[color:var(--v0-text)] shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]" : "bg-white text-[color:var(--v0-text-2)]",
          ].join(" ")}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function SelectField({
  compact = false,
  value,
  options,
  onChange,
}: {
  compact?: boolean;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={[
        "w-full rounded-[14px] border border-[rgba(15,23,42,0.08)] bg-white px-3 text-[color:var(--v0-text)] outline-none",
        compact ? "h-8 text-[12px]" : "h-11 text-sm",
      ].join(" ")}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

function ActionButton({
  compact = false,
  label,
  icon,
  onClick,
  href,
  download,
  disabled = false,
}: {
  compact?: boolean;
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
  href?: string;
  download?: string;
  disabled?: boolean;
}) {
  const className = [
    "inline-flex items-center justify-center border border-[rgba(15,23,42,0.08)] bg-white font-medium text-[color:var(--v0-text-2)] shadow-[0_12px_30px_-28px_rgba(15,23,42,0.18)] transition-colors hover:bg-[rgba(15,23,42,0.03)] disabled:cursor-not-allowed disabled:opacity-45",
    compact
      ? "h-8 min-w-[104px] gap-1.5 rounded-[14px] px-3 text-[12px]"
      : "h-12 min-w-[180px] gap-3 rounded-[18px] px-5 text-sm max-[1360px]:min-w-[136px] max-[1360px]:gap-2 max-[1360px]:px-3.5 max-[1360px]:h-10",
  ].join(" ");

  if (href && !disabled) {
    return (
      <a href={href} download={download} className={className}>
        {icon}
        {label}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>
      {icon}
      {label}
    </button>
  );
}
