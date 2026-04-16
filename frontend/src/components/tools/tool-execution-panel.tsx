"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { Download, ImagePlus, Info, LoaderCircle, Maximize2, RefreshCw, Sparkles, Upload, ZoomIn, ZoomOut } from "lucide-react";
import { type ChangeEvent, type FormEvent, type ReactNode, type SetStateAction, useEffect, useRef, useState } from "react";

import { DEFAULT_BACKGROUND_REMOVER_OPTIONS } from "@/config/workspace";
import { getLocaleMessages } from "@/config/marketing";
import { useToolExecution, type ToolExecutionSnapshot } from "@/hooks/use-tool-execution";
import {
  createEmptyMagicEraserMask,
  createMagicEraserMaskAsset,
  hasMagicEraserMask,
} from "@/lib/magic-eraser-mask";
import { getToolWorkspaceCopy, type ToolWorkspaceCopy } from "@/lib/tool-workspace";
import type { ToolAssetInput, ToolDetail } from "@/types/contracts";
import type { MagicEraserMaskDefinition } from "@/types/magic-eraser-mask";
import type { Locale } from "@/types/marketing";
import type { BackgroundRemoverOptions } from "@/types/workspace";

import { MagicEraserMaskEditor } from "./magic-eraser-mask-editor";
import { getWorkspaceCopy } from "./workspace-copy";

interface ToolExecutionPanelProps {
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

interface BuildToolOptionsPayloadParams {
  toolSlug: string;
  workspace: ToolWorkspaceCopy;
  optionValue: string;
  backgroundRemoverOptions: BackgroundRemoverOptions;
}

const passthroughLoader = ({ src }: ImageLoaderProps) => src;

function clampFeatherStrength(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * 把工作台 UI 状态映射成后端 `tool_options`，作为唯一出口。
 *
 * 这样做可以避免在提交函数里散落条件分支，后续新增参数时只改这里即可。
 */
export function buildToolOptionsPayload({
  toolSlug,
  workspace,
  optionValue,
  backgroundRemoverOptions,
}: BuildToolOptionsPayloadParams): Record<string, string | number | boolean> {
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

function formatAssetSummary(asset: ToolAssetInput | null, fallbackLabel: string): string {
  if (!asset) {
    return fallbackLabel;
  }

  const parts = [asset.filename ?? "image"];
  if (asset.width && asset.height) {
    parts.push(`${asset.width} × ${asset.height}`);
  }
  return parts.join(" · ");
}

function AssetSurface({
  asset,
  alt,
  accent = false,
}: {
  asset: ToolAssetInput;
  alt: string;
  accent?: boolean;
}) {
  const width = asset.width ?? 1200;
  const height = asset.height ?? 900;

  return (
    <div
      className={[
        "relative aspect-[4/3] overflow-hidden rounded-xl border bg-[#080a0f] lg:aspect-[16/10]",
        accent ? "border-blue-500/45" : "border-white/15",
      ].join(" ")}
    >
      <Image
        loader={passthroughLoader}
        unoptimized
        src={asset.url}
        alt={alt}
        width={width}
        height={height}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

function MetricPill({ label, value, helper }: { label: string; value: string; helper?: string | null }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#1b1f27] px-3 py-3">
      <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-500">{label}</p>
      <p className="mt-1 text-sm text-white">{value}</p>
      {helper ? <p className="mt-1 text-xs text-zinc-500">{helper}</p> : null}
    </div>
  );
}

const stageChromeCopy = {
  en: {
    compareView: "Compare",
    singleView: "Single",
    rerun: "Run again",
    runNow: "Run now",
    startUpscale: "Start upscale",
    applyBackground: "Apply background",
    startErase: "Start erase",
    processing: "Processing...",
    completed: "Completed",
    waiting: "Waiting",
    zoomLabel: "100%",
    scaleTitle: "Upscale factor",
    changeBackgroundTitle: "Background style",
    magicHint: "Mask the area in the right panel, then run erase to rebuild the selected region only.",
    maskReady: "Mask ready",
    maskMissing: "No mask yet",
    outputHint: "The processed result will appear here after execution.",
    uploadSupport: "Supports JPG, PNG and WebP. Maximum 10MB.",
  },
  "zh-CN": {
    compareView: "对比视图",
    singleView: "单独视图",
    rerun: "重新处理",
    runNow: "开始处理",
    startUpscale: "开始放大",
    applyBackground: "应用背景",
    startErase: "开始消除",
    processing: "处理中...",
    completed: "处理完成",
    waiting: "等待处理",
    zoomLabel: "100%",
    scaleTitle: "放大倍数",
    changeBackgroundTitle: "背景风格",
    magicHint: "先在右侧面板完成选区，再开始消除，模型只会重建所选区域。",
    maskReady: "已选择范围",
    maskMissing: "未选择范围",
    outputHint: "执行后会在这里显示处理结果。",
    uploadSupport: "支持 JPG、PNG、WebP 格式，最大 10MB。",
  },
  fr: {
    compareView: "Comparer",
    singleView: "Simple",
    rerun: "Relancer",
    runNow: "Exécuter",
    startUpscale: "Lancer l’upscale",
    applyBackground: "Appliquer le fond",
    startErase: "Lancer l’effacement",
    processing: "Traitement...",
    completed: "Terminé",
    waiting: "En attente",
    zoomLabel: "100%",
    scaleTitle: "Facteur d’agrandissement",
    changeBackgroundTitle: "Style de fond",
    magicHint: "Définissez le masque dans le panneau droit puis lancez l’effacement pour reconstruire uniquement la zone sélectionnée.",
    maskReady: "Masque prêt",
    maskMissing: "Aucun masque",
    outputHint: "Le résultat traité apparaîtra ici après exécution.",
    uploadSupport: "Formats pris en charge : JPG, PNG, WebP. Maximum 10MB.",
  },
  es: {
    compareView: "Comparar",
    singleView: "Vista única",
    rerun: "Procesar otra vez",
    runNow: "Ejecutar",
    startUpscale: "Empezar ampliación",
    applyBackground: "Aplicar fondo",
    startErase: "Empezar borrado",
    processing: "Procesando...",
    completed: "Completado",
    waiting: "En espera",
    zoomLabel: "100%",
    scaleTitle: "Factor de ampliación",
    changeBackgroundTitle: "Estilo de fondo",
    magicHint: "Define la máscara en el panel derecho y luego ejecuta el borrado para reconstruir solo la zona seleccionada.",
    maskReady: "Máscara lista",
    maskMissing: "Sin máscara",
    outputHint: "El resultado procesado aparecerá aquí tras la ejecución.",
    uploadSupport: "Compatible con JPG, PNG y WebP. Máximo 10MB.",
  },
} satisfies Record<Locale, Record<string, string>>;

function StageToolbarButton({
  label,
  icon,
  onClick,
  variant = "secondary",
  disabled = false,
  href,
  download,
}: {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  href?: string;
  download?: string;
}) {
  const className = [
    "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60",
    variant === "primary"
      ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:opacity-90"
      : "border border-white/20 bg-white/10 text-white hover:bg-white/15",
  ].join(" ");

  if (href) {
    return (
      <a href={href} download={download} className={className}>
        {icon}
        {label}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {icon}
      {label}
    </button>
  );
}

function StageIconButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-gray-300 transition-colors hover:bg-white/10"
    >
      {children}
    </button>
  );
}

interface WorkspaceStagePanelProps {
  locale: Locale;
  localeCopy: ReturnType<typeof getWorkspaceCopy>["execution"];
  displayTitle: string;
  displayDescription: string;
  categoryValue?: string;
  defaultModel: string;
  downloadLabel: string;
  toolSlug: string;
  workspace: ToolWorkspaceCopy;
  inputAsset: ToolAssetInput | null;
  primaryOutput: ToolAssetInput | null;
  outputAssets: ToolAssetInput[];
  isStreaming: boolean;
  optionValue: string;
  hasMaskSelection: boolean;
  onOptionValueChange: (value: string) => void;
  onRun: () => Promise<void>;
  onUploadFileChange: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
}

function WorkspaceStagePanel({
  locale,
  localeCopy,
  displayTitle,
  displayDescription,
  categoryValue,
  defaultModel,
  downloadLabel,
  toolSlug,
  workspace,
  inputAsset,
  primaryOutput,
  outputAssets,
  isStreaming,
  optionValue,
  hasMaskSelection,
  onOptionValueChange,
  onRun,
  onUploadFileChange,
}: WorkspaceStagePanelProps) {
  const hiddenUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [showComparison, setShowComparison] = useState(true);
  const chromeCopy = stageChromeCopy[locale];
  const resultStatus = isStreaming
    ? chromeCopy.processing
    : primaryOutput
      ? chromeCopy.completed
      : inputAsset
        ? localeCopy.resultReady
        : chromeCopy.waiting;
  const runLabel =
    toolSlug === "image-upscaler"
      ? chromeCopy.startUpscale
      : toolSlug === "magic-eraser"
        ? chromeCopy.startErase
        : toolSlug === "change-background"
          ? chromeCopy.applyBackground
          : inputAsset
            ? chromeCopy.rerun
            : chromeCopy.runNow;

  /**
   * 中央舞台按 Figma 原型分成“工具工具栏 + 结果画布”两段：
   * - 工具栏负责标题、执行 CTA 和少量查看切换；
   * - 画布区域永远优先承载原图与结果，不让参数区挤占主体视觉空间。
   */
  const renderToolSpecificIntro = () => {
    if (!inputAsset) {
      return null;
    }

    if (toolSlug === "image-upscaler" && workspace.option) {
      return (
        <div className="mb-6 rounded-lg border border-white/10 bg-white/5 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-gray-300">{chromeCopy.scaleTitle}</span>
            <span className="text-xs text-gray-500">
              {inputAsset.width && inputAsset.height ? `${inputAsset.width} × ${inputAsset.height}` : localeCopy.fileNotSelectedLabel}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {workspace.option.choices.map((choice) => (
              <button
                key={choice.value}
                type="button"
                onClick={() => onOptionValueChange(choice.value)}
                className={[
                  "rounded-lg py-3 text-sm transition-all",
                  optionValue === choice.value
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                    : "bg-[#2a2a2a] text-gray-400 hover:bg-[#333333]",
                ].join(" ")}
              >
                <div className="font-semibold">{choice.label}</div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (toolSlug === "change-background" && workspace.option) {
      return (
        <div className="mb-6 rounded-lg border border-white/10 bg-white/5 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-gray-300">{chromeCopy.changeBackgroundTitle}</span>
            <span className="text-xs text-gray-500">{defaultModel}</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {workspace.option.choices.map((choice) => (
              <button
                key={choice.value}
                type="button"
                onClick={() => onOptionValueChange(choice.value)}
                className={[
                  "rounded-lg py-3 text-sm transition-all",
                  optionValue === choice.value
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                    : "bg-[#2a2a2a] text-gray-400 hover:bg-[#333333]",
                ].join(" ")}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (toolSlug === "magic-eraser") {
      return (
        <div className="mb-4 rounded-lg border border-blue-500/30 bg-blue-500/10 p-3">
          <div className="flex items-start gap-2">
            <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20">
              <Info className="h-3.5 w-3.5 text-blue-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-blue-400">{chromeCopy.magicHint}</p>
              <p className="mt-1 text-xs text-gray-400">{hasMaskSelection ? chromeCopy.maskReady : chromeCopy.maskMissing}</p>
            </div>
          </div>
        </div>
      );
    }

    if (toolSlug === "background-remover") {
      return (
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowComparison(true)}
              className={[
                "rounded-lg px-4 py-2 text-sm transition-colors",
                showComparison ? "bg-blue-600 text-white" : "bg-white/5 text-gray-400 hover:bg-white/10",
              ].join(" ")}
            >
              {chromeCopy.compareView}
            </button>
            <button
              type="button"
              onClick={() => setShowComparison(false)}
              className={[
                "rounded-lg px-4 py-2 text-sm transition-colors",
                !showComparison ? "bg-blue-600 text-white" : "bg-white/5 text-gray-400 hover:bg-white/10",
              ].join(" ")}
            >
              {chromeCopy.singleView}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <StageIconButton>
              <ZoomOut className="h-4 w-4" />
            </StageIconButton>
            <span className="text-sm text-gray-400">{chromeCopy.zoomLabel}</span>
            <StageIconButton>
              <ZoomIn className="h-4 w-4" />
            </StageIconButton>
            <StageIconButton>
              <Maximize2 className="h-4 w-4" />
            </StageIconButton>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderOutputSurface = () => {
    if (primaryOutput) {
      return <AssetSurface asset={primaryOutput} alt={localeCopy.resultLabel} accent />;
    }

    return (
      <div className="relative flex aspect-[4/3] items-center justify-center rounded-lg border border-white/10 bg-gradient-to-br from-blue-900/20 to-purple-900/20 p-6 lg:aspect-[16/10]">
        {isStreaming ? (
          <div className="text-center">
            <RefreshCw className="mx-auto mb-3 h-8 w-8 animate-spin text-blue-400" />
            <p className="text-sm text-gray-300">{chromeCopy.processing}</p>
          </div>
        ) : (
          <div className="text-center">
            <ImagePlus className="mx-auto mb-3 h-10 w-10 text-gray-500" />
            <p className="text-sm text-gray-400">{chromeCopy.outputHint}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0d0d0d]">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
        <div className="min-w-0">
          <h2 className="text-lg text-white">{displayTitle}</h2>
          <p className="mt-0.5 max-w-[840px] text-sm text-gray-400">{displayDescription}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {categoryValue ? (
              <span className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-zinc-400">
                {categoryValue}
              </span>
            ) : null}
            <span className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-zinc-400">
              {defaultModel}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {inputAsset ? (
            <StageToolbarButton
              label={isStreaming ? chromeCopy.processing : runLabel}
              icon={isStreaming ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              onClick={() => {
                void onRun();
              }}
              variant="primary"
              disabled={isStreaming}
            />
          ) : null}
          {primaryOutput ? (
            <StageToolbarButton
              label={downloadLabel}
              icon={<Download className="h-4 w-4" />}
              href={primaryOutput.url}
              download={primaryOutput.filename ?? `${displayTitle}-result.png`}
            />
          ) : null}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {!inputAsset ? (
          <div className="flex h-full min-h-[360px] items-center justify-center">
            <div className="w-full max-w-2xl">
              <input
                ref={hiddenUploadInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  void onUploadFileChange(event);
                }}
              />
              <button
                type="button"
                onClick={() => hiddenUploadInputRef.current?.click()}
                className="flex w-full aspect-[4/3] flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-white/20 bg-transparent transition-all hover:border-blue-500/50 hover:bg-white/5"
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/5 text-zinc-500 transition-colors group-hover:bg-blue-500/10">
                  <Upload className="h-10 w-10" />
                </div>
                <div className="text-center">
                  <p className="text-lg text-white">{localeCopy.uploadEmptyTitle}</p>
                  <p className="mt-1 text-sm text-gray-400">{chromeCopy.uploadSupport}</p>
                </div>
              </button>
            </div>
          </div>
        ) : (
          <div data-testid="tool-output" className="mx-auto w-full max-w-6xl">
            {renderToolSpecificIntro()}

            {showComparison || toolSlug !== "background-remover" ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm text-gray-400">{localeCopy.originalLabel}</span>
                    <span className="text-xs text-gray-500">{formatAssetSummary(inputAsset, localeCopy.fileNotSelectedLabel)}</span>
                  </div>
                  <AssetSurface asset={inputAsset} alt={localeCopy.originalLabel} />
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm text-gray-400">{localeCopy.resultLabel}</span>
                    <span className={primaryOutput ? "text-xs text-green-400" : "text-xs text-zinc-500"}>{resultStatus}</span>
                  </div>
                  {renderOutputSurface()}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm text-gray-400">{localeCopy.resultLabel}</span>
                  <span className={primaryOutput ? "text-xs text-green-400" : "text-xs text-zinc-500"}>{resultStatus}</span>
                </div>
                {renderOutputSurface()}
              </div>
            )}

            {outputAssets.length > 1 ? (
              <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-zinc-400">
                {localeCopy.outputCountLabel(outputAssets.length)}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

interface WorkspaceInspectorPanelProps {
  locale: Locale;
  localeCopy: ReturnType<typeof getWorkspaceCopy>["execution"];
  execution: ReturnType<typeof getLocaleMessages>["execution"];
  workspace: ToolWorkspaceCopy;
  toolSlug: string;
  inputAsset: ToolAssetInput | null;
  prompt: string;
  optionValue: string;
  backgroundRemoverOptions: BackgroundRemoverOptions;
  magicEraserMask: MagicEraserMaskDefinition;
  hasMaskSelection: boolean;
  isStreaming: boolean;
  combinedError: string | null;
  requestId: string | null;
  latencyMs: number | null;
  usage: ToolExecutionSnapshot["usage"];
  providerTrace: ToolExecutionSnapshot["providerTrace"];
  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  handleFileChange: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  setPromptValue: (value: string) => void;
  setOptionValueState: (value: string) => void;
  setBackgroundRemoverOptionsValue: (value: SetStateAction<BackgroundRemoverOptions>) => void;
  setMagicEraserMaskValue: (value: SetStateAction<MagicEraserMaskDefinition>) => void;
}

function WorkspaceInspectorPanel({
  locale,
  localeCopy,
  execution,
  workspace,
  toolSlug,
  inputAsset,
  prompt,
  optionValue,
  backgroundRemoverOptions,
  magicEraserMask,
  hasMaskSelection,
  isStreaming,
  combinedError,
  requestId,
  latencyMs,
  usage,
  providerTrace,
  submit,
  handleFileChange,
  setPromptValue,
  setOptionValueState,
  setBackgroundRemoverOptionsValue,
  setMagicEraserMaskValue,
}: WorkspaceInspectorPanelProps) {
  const isMagicEraser = toolSlug === "magic-eraser";
  const isBackgroundRemover = toolSlug === "background-remover";
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <form
      data-testid="workspace-params-panel"
      className="flex w-full shrink-0 flex-col border-t border-white/10 bg-[#1a1a1a] lg:w-80 lg:border-l lg:border-t-0"
      onSubmit={submit}
    >
      <div className="border-b border-white/10 px-5 py-4">
        <h3 className="text-sm text-white">{localeCopy.inspectorTitle}</h3>
        <p className="mt-1 text-xs text-gray-500">{localeCopy.inspectorDescription}</p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {isBackgroundRemover ? (
          <>
            <div>
              <label className="mb-2 block text-sm text-gray-300">{localeCopy.recognitionTypeLabel}</label>
              <div className="w-full rounded-lg border border-white/10 bg-[#2a2a2a] px-3 py-2 text-sm text-white">
                {localeCopy.recognitionTypeGeneral}
              </div>
              <p className="mt-1 text-xs text-gray-500">{localeCopy.backgroundParameterTitle}</p>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">{localeCopy.edgeProcessingLabel}</label>
              <div className="w-full rounded-lg border border-white/10 bg-[#2a2a2a] px-3 py-2 text-sm text-white">
                {localeCopy.edgeProcessingAuto}
              </div>
            </div>

            <div>
              <label className="mb-2 flex items-center justify-between text-sm text-gray-300">
                <span>{localeCopy.featherStrengthLabel}</span>
                <span className="text-xs text-blue-400">{backgroundRemoverOptions.featherStrength}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={backgroundRemoverOptions.featherStrength}
                onChange={(event) => {
                  const nextValue = clampFeatherStrength(Number(event.target.value));
                  setBackgroundRemoverOptionsValue((previous) => ({
                    ...previous,
                    featherStrength: nextValue,
                  }));
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-blue-500"
              />
              <div className="mt-1 flex justify-between text-xs text-gray-500">
                <span>锐利</span>
                <span>柔和</span>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm text-gray-300">{localeCopy.outputFormatLabel}</p>
                <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-white/12 bg-white/[0.02]">
                  {(["png", "webp"] as const).map((format) => (
                    <button
                      key={format}
                      type="button"
                      onClick={() =>
                        setBackgroundRemoverOptionsValue((previous) => ({
                          ...previous,
                          outputFormat: format,
                        }))
                      }
                      className={[
                        "px-4 py-1.5 text-xs font-semibold transition-colors",
                        backgroundRemoverOptions.outputFormat === format
                          ? "bg-blue-600 text-white"
                          : "text-zinc-300 hover:bg-white/[0.08]",
                      ].join(" ")}
                    >
                      {format.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <span className="text-sm text-gray-300">{localeCopy.keepOriginalSizeLabel}</span>
              <input
                type="checkbox"
                checked={backgroundRemoverOptions.keepOriginalSize}
                onChange={(event) =>
                  setBackgroundRemoverOptionsValue((previous) => ({
                    ...previous,
                    keepOriginalSize: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 text-blue-500"
              />
            </label>

            <div className="rounded-lg border border-blue-500/35 bg-blue-500/10 p-3">
              <p className="text-sm text-blue-300">{localeCopy.estimatedTimeLabel}</p>
              <p className="mt-1 text-xs text-zinc-100">{localeCopy.estimatedTimeValue}</p>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-lg border border-white/10 bg-[#1b1f27] p-3">
              <p className="mb-2 text-sm text-gray-300">{localeCopy.uploadLabel}</p>
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  void handleFileChange(event);
                }}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white transition-colors hover:bg-blue-500"
                >
                  {localeCopy.chooseFileLabel}
                </button>
                <span className="truncate text-xs text-zinc-400">
                  {inputAsset?.filename ?? localeCopy.fileNotSelectedLabel}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-zinc-500">{workspace.fileHint || localeCopy.uploadHint}</p>
            </div>

            {workspace.promptLabel ? (
              <div className="rounded-lg border border-white/10 bg-[#1b1f27] p-3">
                <p className="mb-2 text-sm text-gray-300">{localeCopy.promptTitle}</p>
                <textarea
                  value={prompt}
                  onChange={(event) => setPromptValue(event.target.value)}
                  className="v0-input min-h-[88px] resize-none rounded-lg border-white/10 bg-[#2a2a2a] px-3 py-2 text-xs"
                  placeholder={workspace.promptPlaceholder ?? execution.promptPlaceholder}
                />
                {workspace.promptHint ? <p className="mt-1.5 text-[11px] leading-5 text-zinc-500">{workspace.promptHint}</p> : null}
              </div>
            ) : null}

            {workspace.option ? (
              <div className="rounded-lg border border-white/10 bg-[#1b1f27] p-3">
                <p className="mb-2 text-sm text-gray-300">{localeCopy.optionsTitle}</p>
                <p className="mb-2 text-[11px] text-zinc-500">{workspace.option.label}</p>
                <div className="grid grid-cols-2 gap-2">
                  {workspace.option.choices.map((choice) => (
                    <button
                      key={choice.value}
                      type="button"
                      onClick={() => setOptionValueState(choice.value)}
                      className={[
                        "rounded-lg px-3 py-2 text-xs transition-colors",
                        optionValue === choice.value
                          ? "bg-blue-600 text-white"
                          : "bg-[#2a2a2a] text-zinc-400 hover:bg-[#333333] hover:text-white",
                      ].join(" ")}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {isMagicEraser ? (
              <div className="rounded-lg border border-white/10 bg-[#1b1f27] p-3">
                <p className="mb-2 text-sm text-gray-300">{localeCopy.maskTitle}</p>
                {inputAsset ? (
                  <MagicEraserMaskEditor
                    locale={locale}
                    asset={inputAsset}
                    value={magicEraserMask}
                    onChange={setMagicEraserMaskValue}
                  />
                ) : (
                  <div className="rounded-lg border border-dashed border-white/10 bg-[#151515] p-4 text-sm text-zinc-500">{localeCopy.uploadHint}</div>
                )}
              </div>
            ) : null}
          </>
        )}

        <div className="rounded-lg border border-white/10 bg-[#1b1f27] p-3">
          <p className="mb-2 text-sm text-gray-300">{localeCopy.toolMetaLabel}</p>
          <div className="space-y-1.5 text-xs text-zinc-400">
            <p>{formatAssetSummary(inputAsset, localeCopy.fileNotSelectedLabel)}</p>
            <p>{hasMaskSelection ? localeCopy.maskTitle : localeCopy.inspectorDescription}</p>
          </div>
        </div>

        {combinedError ? (
          <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
            {combinedError}
          </div>
        ) : null}
      </div>

      <div className="border-t border-white/10 p-4">
        <button
          type="submit"
          disabled={isStreaming}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isStreaming ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {isStreaming ? execution.submitRunning : execution.submitIdle}
        </button>
        <p className="mt-2 text-[11px] leading-5 text-zinc-500">{localeCopy.inspectorDescription}</p>
      </div>

      <div className="border-t border-white/10 p-4">
        <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-zinc-500">{localeCopy.metricsTitle}</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-2">
          <MetricPill label={execution.metricLabels.requestId} value={requestId ?? "--"} />
          <MetricPill label={execution.metricLabels.latency} value={latencyMs !== null ? `${latencyMs} ms` : "--"} />
          <MetricPill
            label={execution.metricLabels.usage}
            value={usage ? execution.usageSummary(usage.input_tokens, usage.output_tokens) : "--"}
            helper={usage?.resolution ?? null}
          />
          <MetricPill
            label={execution.metricLabels.provider}
            value={providerTrace ? `${providerTrace.provider} / ${providerTrace.routing_mode}` : "--"}
            helper={usage?.image_count ? localeCopy.outputCountLabel(usage.image_count) : null}
          />
        </div>
      </div>
    </form>
  );
}

export function ToolExecutionPanel({
  locale,
  tool,
  displayTitle,
  displayDescription,
  categoryValue,
  inputAsset: controlledInputAsset,
  onInputAssetChange,
  prompt: controlledPrompt,
  onPromptChange,
  optionValue: controlledOptionValue,
  onOptionChange,
  backgroundRemoverOptions: controlledBackgroundRemoverOptions,
  onBackgroundRemoverOptionsChange,
  magicEraserMask: controlledMask,
  onMaskChange,
  initialExecutionState,
  onOutputReady,
  onExecutionStateChange,
}: ToolExecutionPanelProps) {
  const messages = getLocaleMessages(locale);
  const execution = messages.execution;
  const workspace = getToolWorkspaceCopy(locale, tool.slug);
  const localeCopy = getWorkspaceCopy(locale).execution;
  const isMagicEraser = tool.slug === "magic-eraser";
  const isImageTool = tool.mode === "image";

  const [internalPrompt, setInternalPrompt] = useState("");
  const [internalInputAsset, setInternalInputAsset] = useState<ToolAssetInput | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [internalOptionValue, setInternalOptionValue] = useState(workspace.option?.defaultValue ?? "");
  const [internalBackgroundRemoverOptions, setInternalBackgroundRemoverOptions] = useState<BackgroundRemoverOptions>({
    ...DEFAULT_BACKGROUND_REMOVER_OPTIONS,
  });
  const [internalMagicEraserMask, setInternalMagicEraserMask] = useState<MagicEraserMaskDefinition>(createEmptyMagicEraserMask());

  const isPromptControlled = controlledPrompt !== undefined;
  const isInputAssetControlled = controlledInputAsset !== undefined;
  const isOptionControlled = controlledOptionValue !== undefined;
  const isBackgroundRemoverOptionsControlled = controlledBackgroundRemoverOptions !== undefined;
  const isMaskControlled = controlledMask !== undefined;

  const prompt = isPromptControlled ? controlledPrompt : internalPrompt;
  const inputAsset = isInputAssetControlled ? controlledInputAsset : internalInputAsset;
  const optionValue = isOptionControlled ? controlledOptionValue : internalOptionValue;
  const backgroundRemoverOptions = isBackgroundRemoverOptionsControlled
    ? controlledBackgroundRemoverOptions
    : internalBackgroundRemoverOptions;
  const magicEraserMask = isMaskControlled ? controlledMask : internalMagicEraserMask;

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

  const setBackgroundRemoverOptionsValue = (value: SetStateAction<BackgroundRemoverOptions>) => {
    const nextValue = typeof value === "function" ? value(backgroundRemoverOptions) : value;
    if (onBackgroundRemoverOptionsChange) {
      onBackgroundRemoverOptionsChange(nextValue);
      return;
    }
    setInternalBackgroundRemoverOptions(nextValue);
  };

  const setMagicEraserMaskValue = (value: SetStateAction<MagicEraserMaskDefinition>) => {
    const nextValue = typeof value === "function" ? value(magicEraserMask) : value;
    if (onMaskChange) {
      onMaskChange(nextValue);
      return;
    }
    setInternalMagicEraserMask(nextValue);
  };

  const { execute, output, outputAssets, isStreaming, error, requestId, latencyMs, usage, providerTrace } =
    useToolExecution(tool.slug, execution.messages, locale, {
      initialState: initialExecutionState,
      onStateChange: onExecutionStateChange,
    });

  const combinedError = fileError ?? error;
  const primaryOutput = outputAssets[0] ?? null;
  const hasMaskSelection = hasMagicEraserMask(magicEraserMask);

  useEffect(() => {
    if (!onOutputReady) {
      return;
    }

    onOutputReady({
      output,
      outputAssets,
      isStreaming,
      requestId,
      latencyMs,
      error,
      usage,
      providerTrace,
    });
  }, [error, isStreaming, latencyMs, onOutputReady, output, outputAssets, providerTrace, requestId, usage]);

  const runExecution = async () => {
    setFileError(null);

    if (isImageTool) {
      if (!inputAsset) {
        setFileError(localeCopy.uploadRequiredError);
        return;
      }

      let maskAsset: ToolAssetInput | undefined;
      if (isMagicEraser) {
        try {
          maskAsset = (await createMagicEraserMaskAsset(inputAsset, magicEraserMask)) ?? undefined;
        } catch {
          setFileError(localeCopy.maskBuildError);
          return;
        }
      }

      const toolOptions = buildToolOptionsPayload({
        toolSlug: tool.slug,
        workspace,
        optionValue,
        backgroundRemoverOptions,
      });

      await execute(
        {
          input_asset: inputAsset,
          mask_asset: maskAsset,
          prompt: workspace.promptLabel ? prompt || undefined : undefined,
          tool_options: toolOptions,
        },
        tool.default_model,
      );
      return;
    }

    await execute({ prompt }, tool.default_model);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await runExecution();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setInputAssetValue(null);
      setMagicEraserMaskValue(createEmptyMagicEraserMask());
      return;
    }

    try {
      setFileError(null);
      const asset = await fileToAsset(file);
      setInputAssetValue(asset);
      setMagicEraserMaskValue(createEmptyMagicEraserMask());
    } catch {
      setFileError(localeCopy.fileReadError);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
      <WorkspaceStagePanel
        locale={locale}
        localeCopy={localeCopy}
        displayTitle={displayTitle ?? tool.name}
        displayDescription={displayDescription ?? tool.description}
        categoryValue={categoryValue ?? tool.category}
        defaultModel={tool.default_model}
        downloadLabel={workspace.downloadLabel}
        toolSlug={tool.slug}
        workspace={workspace}
        inputAsset={inputAsset}
        primaryOutput={primaryOutput}
        outputAssets={outputAssets}
        isStreaming={isStreaming}
        optionValue={optionValue}
        hasMaskSelection={hasMaskSelection}
        onOptionValueChange={setOptionValueState}
        onRun={runExecution}
        onUploadFileChange={handleFileChange}
      />

      <WorkspaceInspectorPanel
        locale={locale}
        localeCopy={localeCopy}
        execution={execution}
        workspace={workspace}
        toolSlug={tool.slug}
        inputAsset={inputAsset}
        prompt={prompt}
        optionValue={optionValue}
        backgroundRemoverOptions={backgroundRemoverOptions}
        magicEraserMask={magicEraserMask}
        hasMaskSelection={hasMaskSelection}
        isStreaming={isStreaming}
        combinedError={combinedError}
        requestId={requestId}
        latencyMs={latencyMs}
        usage={usage}
        providerTrace={providerTrace}
        submit={submit}
        handleFileChange={handleFileChange}
        setPromptValue={setPromptValue}
        setOptionValueState={setOptionValueState}
        setBackgroundRemoverOptionsValue={setBackgroundRemoverOptionsValue}
        setMagicEraserMaskValue={setMagicEraserMaskValue}
      />
    </div>
  );
}
