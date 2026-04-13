"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { Download, ImagePlus, LoaderCircle, Sparkles, Upload } from "lucide-react";
import { type ChangeEvent, type FormEvent, type SetStateAction, useEffect, useRef, useState } from "react";

import { MagicEraserMaskEditor } from "@/components/tools/magic-eraser-mask-editor";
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
  magicEraserMask?: MagicEraserMaskDefinition;
  onMaskChange?: (mask: MagicEraserMaskDefinition) => void;
  initialExecutionState?: ToolExecutionSnapshot | null;
  onOutputReady?: (state: ToolExecutionSnapshot) => void;
  onExecutionStateChange?: (state: ToolExecutionSnapshot) => void;
}

const toolExecutionLocaleCopy: Record<
  Locale,
  {
    uploadRequiredError: string;
    maskBuildError: string;
    fileReadError: string;
    workspaceBadge: string;
    inspectorTitle: string;
    inspectorDescription: string;
    uploadLabel: string;
    uploadHint: string;
    promptTitle: string;
    optionsTitle: string;
    maskTitle: string;
    metricsTitle: string;
    originalLabel: string;
    resultLabel: string;
    resultReady: string;
    resultWaiting: string;
    resultComplete: string;
    uploadEmptyTitle: string;
    uploadEmptyDescription: string;
    uploadAction: string;
    runningHint: string;
    resultEmptyTitle: string;
    resultEmptyDescription: string;
    toolMetaLabel: string;
    outputCountLabel: (count: number) => string;
  }
> = {
  en: {
    uploadRequiredError: "Upload an image before running the tool.",
    maskBuildError: "We could not build the erase mask. Please redraw the selection and try again.",
    fileReadError: "We could not read the file. Please choose another image.",
    workspaceBadge: "Workspace",
    inspectorTitle: "Parameters",
    inspectorDescription: "Configure upload, prompt and tool options here.",
    uploadLabel: "Upload",
    uploadHint: "Click to replace the current image.",
    promptTitle: "Prompt",
    optionsTitle: "Options",
    maskTitle: "Mask",
    metricsTitle: "Execution metrics",
    originalLabel: "Original",
    resultLabel: "Result",
    resultReady: "Ready to run",
    resultWaiting: "Waiting",
    resultComplete: "Completed",
    uploadEmptyTitle: "Click or drag an image here",
    uploadEmptyDescription: "Supports JPG, PNG and WebP. After upload, the workspace will switch to comparison mode.",
    uploadAction: "Choose image",
    runningHint: "Running",
    resultEmptyTitle: "Run the tool to generate a result",
    resultEmptyDescription: "The processed output will appear here after execution.",
    toolMetaLabel: "Tool info",
    outputCountLabel: (count) => `${count} output image${count > 1 ? "s" : ""}`,
  },
  "zh-CN": {
    uploadRequiredError: "请先上传图片后再执行。",
    maskBuildError: "消除范围生成失败，请重新框选后重试。",
    fileReadError: "图片读取失败，请重新选择文件。",
    workspaceBadge: "工作台",
    inspectorTitle: "参数设置",
    inspectorDescription: "在这里统一调整上传、提示词和工具参数。",
    uploadLabel: "上传图片",
    uploadHint: "可随时替换当前图片。",
    promptTitle: "提示词",
    optionsTitle: "参数选项",
    maskTitle: "蒙版",
    metricsTitle: "执行指标",
    originalLabel: "原图",
    resultLabel: "处理结果",
    resultReady: "待执行",
    resultWaiting: "待生成",
    resultComplete: "处理完成",
    uploadEmptyTitle: "点击上传或拖拽图片到这里",
    uploadEmptyDescription: "支持 JPG、PNG、WebP。上传后会切换到对比工作区。",
    uploadAction: "选择图片",
    runningHint: "处理中",
    resultEmptyTitle: "执行后将在这里显示结果",
    resultEmptyDescription: "上传图片并运行当前工具后，结果会显示在这里。",
    toolMetaLabel: "工具信息",
    outputCountLabel: (count) => `${count} 张输出图片`,
  },
  fr: {
    uploadRequiredError: "Importez une image avant d’exécuter l’outil.",
    maskBuildError: "Impossible de générer le masque d’effacement. Redessinez la sélection puis réessayez.",
    fileReadError: "Impossible de lire le fichier. Choisissez une autre image.",
    workspaceBadge: "Workspace",
    inspectorTitle: "Paramètres",
    inspectorDescription: "Réglez ici l’import, le prompt et les options.",
    uploadLabel: "Importer",
    uploadHint: "Vous pouvez remplacer l’image à tout moment.",
    promptTitle: "Prompt",
    optionsTitle: "Options",
    maskTitle: "Masque",
    metricsTitle: "Métriques",
    originalLabel: "Original",
    resultLabel: "Résultat",
    resultReady: "Prêt",
    resultWaiting: "En attente",
    resultComplete: "Terminé",
    uploadEmptyTitle: "Cliquez ou glissez une image ici",
    uploadEmptyDescription: "JPG, PNG et WebP pris en charge.",
    uploadAction: "Choisir une image",
    runningHint: "Traitement",
    resultEmptyTitle: "Le résultat apparaîtra ici",
    resultEmptyDescription: "Lancez l’outil après import pour générer le résultat.",
    toolMetaLabel: "Infos outil",
    outputCountLabel: (count) => `${count} image${count > 1 ? "s" : ""} de sortie`,
  },
  es: {
    uploadRequiredError: "Sube una imagen antes de ejecutar la herramienta.",
    maskBuildError: "No pudimos crear la máscara. Redibuja la selección e inténtalo de nuevo.",
    fileReadError: "No pudimos leer el archivo. Elige otra imagen.",
    workspaceBadge: "Workspace",
    inspectorTitle: "Parámetros",
    inspectorDescription: "Ajusta aquí la subida, el prompt y las opciones.",
    uploadLabel: "Subir imagen",
    uploadHint: "Puedes reemplazar la imagen en cualquier momento.",
    promptTitle: "Prompt",
    optionsTitle: "Opciones",
    maskTitle: "Máscara",
    metricsTitle: "Métricas",
    originalLabel: "Original",
    resultLabel: "Resultado",
    resultReady: "Listo",
    resultWaiting: "En espera",
    resultComplete: "Completado",
    uploadEmptyTitle: "Haz clic o arrastra una imagen aquí",
    uploadEmptyDescription: "Compatible con JPG, PNG y WebP.",
    uploadAction: "Elegir imagen",
    runningHint: "Procesando",
    resultEmptyTitle: "El resultado aparecerá aquí",
    resultEmptyDescription: "Ejecuta la herramienta para generar la salida.",
    toolMetaLabel: "Info de herramienta",
    outputCountLabel: (count) => `${count} imagen${count > 1 ? "es" : ""} de salida`,
  },
};

const passthroughLoader = ({ src }: ImageLoaderProps) => src;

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

function normalizeOptionValue(rawValue: string): string | number {
  const numeric = Number(rawValue);
  if (!Number.isNaN(numeric) && rawValue.trim() !== "") {
    return numeric;
  }
  return rawValue;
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
        "relative aspect-[4/3] overflow-hidden rounded-xl border bg-[#111111] lg:aspect-[16/10]",
        accent ? "border-blue-500/40" : "border-white/10",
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
    <div className="rounded-lg border border-white/10 bg-[#202020] px-3 py-3">
      <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-500">{label}</p>
      <p className="mt-1 text-sm text-white">{value}</p>
      {helper ? <p className="mt-1 text-xs text-zinc-500">{helper}</p> : null}
    </div>
  );
}

type ToolExecutionLocaleCopyValue = (typeof toolExecutionLocaleCopy)[Locale];

function formatAssetSummary(asset: ToolAssetInput | null): string {
  if (!asset) {
    return "--";
  }

  const parts = [asset.filename ?? "image"];
  if (asset.width && asset.height) {
    parts.push(`${asset.width} × ${asset.height}`);
  }

  return parts.join(" · ");
}

interface WorkspaceStagePanelProps {
  localeCopy: ToolExecutionLocaleCopyValue;
  displayTitle: string;
  displayDescription: string;
  categoryValue?: string;
  defaultModel: string;
  downloadLabel: string;
  inputAsset: ToolAssetInput | null;
  primaryOutput: ToolAssetInput | null;
  outputAssets: ToolAssetInput[];
  isStreaming: boolean;
  onUploadFileChange: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
}

/**
 * 中央舞台按 Figma Make 的工作区布局重写：
 * - 顶部是工具标题与结果相关动作；
 * - 空态时只显示大上传面板；
 * - 有输入后进入“原图 / 结果”双栏对比，而不是旧版的大卡片拼贴。
 */
function WorkspaceStagePanel({
  localeCopy,
  displayTitle,
  displayDescription,
  categoryValue,
  defaultModel,
  downloadLabel,
  inputAsset,
  primaryOutput,
  outputAssets,
  isStreaming,
  onUploadFileChange,
}: WorkspaceStagePanelProps) {
  const hiddenUploadInputRef = useRef<HTMLInputElement | null>(null);
  const resultStatus = isStreaming
    ? localeCopy.runningHint
    : primaryOutput
      ? localeCopy.resultComplete
      : inputAsset
        ? localeCopy.resultReady
        : localeCopy.resultWaiting;

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0d0d0d]">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
        <div className="min-w-0">
          <h2 className="text-base font-medium text-white">{displayTitle}</h2>
          <p className="mt-0.5 text-xs text-zinc-500">{displayDescription}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
            <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1">{categoryValue}</span>
            <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1">{defaultModel}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-zinc-300">{resultStatus}</span>
          {primaryOutput ? (
            <a
              href={primaryOutput.url}
              download={primaryOutput.filename ?? `${displayTitle}-result.png`}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs text-white transition-colors hover:bg-blue-500"
            >
              <Download className="h-4 w-4" />
              {downloadLabel}
            </a>
          ) : null}
        </div>
      </div>

      <div className="flex-1 overflow-hidden px-5 py-4">
        {!inputAsset ? (
          <div className="flex h-full min-h-[360px] items-center justify-center">
            <div className="w-full max-w-[900px]">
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
                className="flex w-full aspect-[16/10] flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-white/15 bg-transparent transition-colors hover:border-blue-500/50 hover:bg-white/5"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/5 text-zinc-500 transition-colors hover:text-blue-400">
                  <Upload className="h-8 w-8" />
                </div>
                <div className="text-center">
                  <p className="text-base text-white">{localeCopy.uploadEmptyTitle}</p>
                  <p className="mt-1 text-sm text-zinc-500">{localeCopy.uploadEmptyDescription}</p>
                </div>
                <span className="rounded-lg bg-white/5 px-4 py-2 text-xs text-zinc-300">{localeCopy.uploadAction}</span>
              </button>
            </div>
          </div>
        ) : (
          <div data-testid="tool-output" className="mx-auto flex h-full w-full max-w-6xl flex-col justify-center">
            <div className="grid gap-4 xl:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs text-zinc-400">{localeCopy.originalLabel}</span>
                  <span className="text-[11px] text-zinc-500">{formatAssetSummary(inputAsset)}</span>
                </div>
                <AssetSurface asset={inputAsset} alt={localeCopy.originalLabel} />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs text-zinc-400">{localeCopy.resultLabel}</span>
                  <span className={primaryOutput ? "text-[11px] text-emerald-400" : "text-[11px] text-zinc-500"}>{resultStatus}</span>
                </div>
                {primaryOutput ? (
                  <AssetSurface asset={primaryOutput} alt={localeCopy.resultLabel} accent />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-white/10 bg-white/5 p-6 text-center lg:aspect-[16/10]">
                    <div>
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-zinc-500">
                        {isStreaming ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                      </div>
                      <p className="mt-3 text-sm text-white">{localeCopy.resultEmptyTitle}</p>
                      <p className="mt-1.5 text-xs text-zinc-500">{localeCopy.resultEmptyDescription}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {outputAssets.length > 1 ? (
              <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-zinc-400">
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
  execution: ReturnType<typeof getLocaleMessages>["execution"];
  workspace: ToolWorkspaceCopy;
  localeCopy: ToolExecutionLocaleCopyValue;
  isMagicEraser: boolean;
  inputAsset: ToolAssetInput | null;
  prompt: string;
  optionValue: string;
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
  setMagicEraserMaskValue: (value: SetStateAction<MagicEraserMaskDefinition>) => void;
}

function WorkspaceInspectorPanel({
  locale,
  execution,
  workspace,
  localeCopy,
  isMagicEraser,
  inputAsset,
  prompt,
  optionValue,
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
  setMagicEraserMaskValue,
}: WorkspaceInspectorPanelProps) {
  return (
    <form className="flex w-full shrink-0 flex-col border-t border-white/10 bg-[#17181c] lg:w-[304px] lg:border-l lg:border-t-0" onSubmit={submit}>
      <div className="border-b border-white/10 px-4 py-3">
        <h3 className="text-sm font-medium text-white">{localeCopy.inspectorTitle}</h3>
      </div>

      <div className="grid gap-3 p-3">
        <div className="rounded-xl border border-white/10 bg-[#202020] p-3">
          <p className="mb-2 text-xs font-medium text-zinc-300">{localeCopy.uploadLabel}</p>
          <input
            type="file"
            accept="image/*"
            className="w-full rounded-lg border border-white/10 bg-[#2a2a2a] px-3 py-2 text-xs text-zinc-200 file:mr-3 file:rounded-md file:border-0 file:bg-blue-600 file:px-3 file:py-1.5 file:text-xs file:text-white"
            onChange={(event) => {
              void handleFileChange(event);
            }}
          />
          <p className="mt-1.5 text-[11px] leading-5 text-zinc-500">{workspace.fileHint || localeCopy.uploadHint}</p>
        </div>

        {workspace.promptLabel ? (
          <div className="rounded-xl border border-white/10 bg-[#202020] p-3">
            <p className="mb-2 text-xs font-medium text-zinc-300">{localeCopy.promptTitle}</p>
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
          <div className="rounded-xl border border-white/10 bg-[#202020] p-3">
            <p className="mb-2 text-xs font-medium text-zinc-300">{localeCopy.optionsTitle}</p>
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
          <div className="rounded-xl border border-white/10 bg-[#202020] p-3">
            <p className="mb-2 text-xs font-medium text-zinc-300">{localeCopy.maskTitle}</p>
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

        <div className="rounded-xl border border-white/10 bg-[#202020] p-3">
          <p className="mb-2 text-xs font-medium text-zinc-300">{localeCopy.toolMetaLabel}</p>
          <div className="space-y-1.5 text-xs text-zinc-400">
            <p>{formatAssetSummary(inputAsset)}</p>
            <p>{hasMaskSelection ? localeCopy.maskTitle : localeCopy.inspectorDescription}</p>
          </div>
        </div>

        {combinedError ? (
          <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
            {combinedError}
          </div>
        ) : null}
      </div>

      <div className="border-t border-white/10 p-3">
        <button
          type="submit"
          disabled={isStreaming}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isStreaming ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {isStreaming ? execution.submitRunning : execution.submitIdle}
        </button>
        <p className="mt-2 text-[11px] leading-5 text-zinc-500">{isMagicEraser && hasMaskSelection ? workspace.promptHint : localeCopy.inspectorDescription}</p>
      </div>

      <div className="border-t border-white/10 p-3">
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
  magicEraserMask: controlledMask,
  onMaskChange,
  initialExecutionState,
  onOutputReady,
  onExecutionStateChange,
}: ToolExecutionPanelProps) {
  const messages = getLocaleMessages(locale);
  const execution = messages.execution;
  const workspace = getToolWorkspaceCopy(locale, tool.slug);
  const localeCopy = toolExecutionLocaleCopy[locale];
  const isMagicEraser = tool.slug === "magic-eraser";
  const [internalPrompt, setInternalPrompt] = useState("");
  const [internalInputAsset, setInternalInputAsset] = useState<ToolAssetInput | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [internalOptionValue, setInternalOptionValue] = useState(workspace.option?.defaultValue ?? "");
  const [internalMagicEraserMask, setInternalMagicEraserMask] = useState<MagicEraserMaskDefinition>(
    createEmptyMagicEraserMask(),
  );
  const isPromptControlled = controlledPrompt !== undefined;
  const isInputAssetControlled = controlledInputAsset !== undefined;
  const isOptionControlled = controlledOptionValue !== undefined;
  const isMaskControlled = controlledMask !== undefined;

  const prompt = isPromptControlled ? controlledPrompt : internalPrompt;
  const inputAsset = isInputAssetControlled ? controlledInputAsset : internalInputAsset;
  const optionValue = isOptionControlled ? controlledOptionValue : internalOptionValue;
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
  const isImageTool = tool.mode === "image";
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

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFileError(null);

    if (isImageTool) {
      if (!inputAsset) {
        setFileError(localeCopy.uploadRequiredError);
        return;
      }

      const toolOptions = workspace.option ? { [workspace.option.key]: normalizeOptionValue(optionValue) } : {};
      let maskAsset: ToolAssetInput | undefined;

      if (isMagicEraser) {
        try {
          maskAsset = (await createMagicEraserMaskAsset(inputAsset, magicEraserMask)) ?? undefined;
        } catch {
          setFileError(localeCopy.maskBuildError);
          return;
        }
      }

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
        localeCopy={localeCopy}
        displayTitle={displayTitle ?? tool.name}
        displayDescription={displayDescription ?? tool.description}
        categoryValue={categoryValue ?? tool.category}
        defaultModel={tool.default_model}
        downloadLabel={workspace.downloadLabel}
        inputAsset={inputAsset}
        primaryOutput={primaryOutput}
        outputAssets={outputAssets}
        isStreaming={isStreaming}
        onUploadFileChange={handleFileChange}
      />

      <WorkspaceInspectorPanel
        locale={locale}
        execution={execution}
        workspace={workspace}
        localeCopy={localeCopy}
        isMagicEraser={isMagicEraser}
        inputAsset={inputAsset}
        prompt={prompt}
        optionValue={optionValue}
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
        setMagicEraserMaskValue={setMagicEraserMaskValue}
      />
    </div>
  );
}
