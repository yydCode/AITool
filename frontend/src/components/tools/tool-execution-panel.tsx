"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { Download, ImagePlus, Sparkles } from "lucide-react";
import { type ChangeEvent, type FormEvent, useState } from "react";

import { MagicEraserMaskEditor } from "@/components/tools/magic-eraser-mask-editor";
import { getToolStageCopy, getToolStageMedia } from "@/config/tool-media";
import { getLocaleMessages } from "@/config/marketing";
import { useToolExecution } from "@/hooks/use-tool-execution";
import {
  createEmptyMagicEraserMask,
  createMagicEraserMaskAsset,
  hasMagicEraserMask,
} from "@/lib/magic-eraser-mask";
import { getToolWorkspaceCopy } from "@/lib/tool-workspace";
import type { ToolAssetInput, ToolDetail } from "@/types/contracts";
import type { MagicEraserMaskDefinition } from "@/types/magic-eraser-mask";
import type { Locale } from "@/types/marketing";

interface ToolExecutionPanelProps {
  locale: Locale;
  tool: ToolDetail;
  categoryValue?: string;
}

const toolExecutionLocaleCopy: Record<
  Locale,
  {
    inputBadge: string;
    outputBadge: string;
    watermarkLabel: string;
    watermarkSample: string;
    workspaceBadge: string;
    uploadSettingsTitle: string;
    uploadRequiredError: string;
    maskBuildError: string;
    fileReadError: string;
    maskPlaceholder: string;
    loaded: string;
    waiting: string;
    maskReadyHint: string;
    promptOnlyHint: string;
    resultReadyHint: string;
    resultDescription: string;
    inputReferenceTitle: string;
    downloadLaneTitle: string;
    reviewNoteTitle: string;
    reviewNoteDescription: string;
    extraResultsLabel: (count: number) => string;
    outputImageCountLabel: (count: number) => string;
  }
> = {
  en: {
    inputBadge: "Input",
    outputBadge: "Output",
    watermarkLabel: "Watermark preview",
    watermarkSample: "Sample watermark",
    workspaceBadge: "Workspace",
    uploadSettingsTitle: "Upload and settings",
    uploadRequiredError: "Upload an image before running the tool.",
    maskBuildError: "We could not build the erase mask. Please redraw the selection and try again.",
    fileReadError: "We could not read the file. Please choose another image.",
    maskPlaceholder: "After uploading an image, you can paint or draw a box here to define the exact erase area.",
    loaded: "Loaded",
    waiting: "Waiting",
    maskReadyHint: "A precise selection is ready, so execution will prioritize localized removal inside the selected area.",
    promptOnlyHint: "Without a mask, the removal will rely on the prompt only.",
    resultReadyHint: "Your result stage will appear on the right after execution.",
    resultDescription: "Your output appears here with preview and download controls.",
    inputReferenceTitle: "Input reference",
    downloadLaneTitle: "Download lane",
    reviewNoteTitle: "Review note",
    reviewNoteDescription: "Check the edge quality, local texture, and overall blend before downloading or moving to the next tool.",
    extraResultsLabel: (count) => `more result${count > 1 ? "s" : ""}`,
    outputImageCountLabel: (count) => `${count} output image${count > 1 ? "s" : ""}`,
  },
  "zh-CN": {
    inputBadge: "输入",
    outputBadge: "输出",
    watermarkLabel: "水印预览",
    watermarkSample: "示例水印",
    workspaceBadge: "工作区",
    uploadSettingsTitle: "上传与设置",
    uploadRequiredError: "请先上传图片后再执行。",
    maskBuildError: "消除范围生成失败，请重新框选或刷新页面后重试。",
    fileReadError: "图片读取失败，请重新选择文件。",
    maskPlaceholder: "上传图片后，可在这里通过涂抹或框选精确指定要消除的范围。",
    loaded: "已加载",
    waiting: "待上传",
    maskReadyHint: "已带上精确选区，执行时会优先按选中范围做局部移除。",
    promptOnlyHint: "如不选区，将仅根据提示词做局部移除判断。",
    resultReadyHint: "上传后会在右侧看到结果舞台。",
    resultDescription: "结果会在这里展示，支持预览和下载。",
    inputReferenceTitle: "输入参考",
    downloadLaneTitle: "下载区域",
    reviewNoteTitle: "检查建议",
    reviewNoteDescription: "先看主体边缘、局部纹理和背景融合，再决定是否下载或切换到下一步工具。",
    extraResultsLabel: () => "个额外结果",
    outputImageCountLabel: (count) => `${count} 张输出`,
  },
};

const passthroughLoader = ({ src }: ImageLoaderProps) => src;

function AssetCard({
  src,
  alt,
  muted = false,
  className,
}: {
  src: ToolAssetInput;
  alt: string;
  muted?: boolean;
  className?: string;
}) {
  const width = src.width ?? 1200;
  const height = src.height ?? 1200;

  return (
    <div className={[
      "overflow-hidden rounded-[24px] border",
      muted
        ? "border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)]"
        : "border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel)]",
      className,
    ].filter(Boolean).join(" ")}>
      <div className="relative aspect-square">
        <Image loader={passthroughLoader} unoptimized src={src.url} alt={alt} width={width} height={height} className="h-full w-full object-cover" />
      </div>
    </div>
  );
}

function ToolPlaceholderStage({ tool, locale }: { tool: ToolDetail; locale: Locale }) {
  const media = getToolStageMedia(tool.slug);
  const stageCopy = getToolStageCopy(locale, tool.slug);
  const localeCopy = toolExecutionLocaleCopy[locale];
  const overlayLabel = tool.slug === "watermark-remover" ? localeCopy.watermarkLabel : stageCopy.overlayLabel;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="relative overflow-hidden rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)]">
        <div className="relative aspect-[1/1.04]">
          <Image src={media.primary.src} alt={media.primary.alt} fill unoptimized sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover brightness-[0.82] saturate-[0.78] blur-[1px]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.06)_0%,rgba(5,7,11,0.2)_36%,rgba(5,7,11,0.8)_100%)]" />
          {tool.slug === "watermark-remover" ? (
            <div className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 -rotate-[18deg] rounded-full border border-white/14 bg-black/28 px-6 py-3 text-center text-sm font-semibold uppercase tracking-[0.24em] text-[rgba(255,255,255,0.62)] backdrop-blur-md">
              {localeCopy.watermarkSample}
            </div>
          ) : null}
          <span className="absolute left-4 top-4 rounded-full border border-white/12 bg-black/28 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[rgba(255,255,255,0.82)]">
            {localeCopy.inputBadge}
          </span>
        </div>
      </div>
      <div className="relative overflow-hidden rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(126,140,255,0.22),transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(5,7,11,0.16))]" />
        <div className="relative aspect-[1/1.04]">
          <Image src={media.secondary.src} alt={media.secondary.alt} fill unoptimized sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.02)_0%,rgba(5,7,11,0.12)_30%,rgba(5,7,11,0.72)_100%)]" />
          <span className="absolute left-4 top-4 rounded-full border border-emerald-400/18 bg-emerald-400/12 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-emerald-100">
            {localeCopy.outputBadge}
          </span>
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-lg font-semibold text-[rgb(255,255,255)]">{stageCopy.status}</p>
              <p className="mt-1 text-sm text-[rgba(255,255,255,0.62)]">{overlayLabel}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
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

function normalizeOptionValue(rawValue: string): string | number {
  const numeric = Number(rawValue);
  if (!Number.isNaN(numeric) && rawValue.trim() !== "") {
    return numeric;
  }
  return rawValue;
}

function MetricPill({ label, value, helper }: { label: string; value: string; helper?: string | null }) {
  return (
    <div className="v0-metric min-w-[136px] flex-1">
      <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{label}</p>
      <p className="mt-1 break-all text-sm font-semibold text-[color:var(--v0-text)]">{value}</p>
      {helper ? <p className="mt-1 text-xs text-[color:var(--v0-text-3)]">{helper}</p> : null}
    </div>
  );
}

export function ToolExecutionPanel({ locale, tool, categoryValue }: ToolExecutionPanelProps) {
  const messages = getLocaleMessages(locale);
  const execution = messages.execution;
  const workspace = getToolWorkspaceCopy(locale, tool.slug);
  const localeCopy = toolExecutionLocaleCopy[locale];
  const isMagicEraser = tool.slug === "magic-eraser";
  const [prompt, setPrompt] = useState("");
  const [inputAsset, setInputAsset] = useState<ToolAssetInput | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [optionValue, setOptionValue] = useState(workspace.option?.defaultValue ?? "");
  const [magicEraserMask, setMagicEraserMask] = useState<MagicEraserMaskDefinition>(
    createEmptyMagicEraserMask(),
  );
  const { execute, output, outputAssets, isStreaming, error, requestId, latencyMs, usage, providerTrace } = useToolExecution(
    tool.slug,
    execution.messages,
    locale,
  );

  const combinedError = fileError ?? error;
  const isImageTool = tool.mode === "image";
  const primaryOutput = outputAssets[0] ?? null;
  const hasMaskSelection = hasMagicEraserMask(magicEraserMask);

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
          maskAsset = (
            await createMagicEraserMaskAsset(inputAsset, magicEraserMask)
          ) ?? undefined;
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
      setInputAsset(null);
      setMagicEraserMask(createEmptyMagicEraserMask());
      return;
    }

    try {
      setFileError(null);
      const asset = await fileToAsset(file);
      setInputAsset(asset);
      setMagicEraserMask(createEmptyMagicEraserMask());
    } catch {
      setFileError(localeCopy.fileReadError);
    }
  };

  return (
    <section id="workspace" className="v0-workspace-section scroll-mt-28 pb-0 pt-0">
      <div className="mx-auto w-full max-w-6xl">
        <div className="v0-gradient-border v0-workbench-grid rounded-[36px] border border-[color:var(--v0-border)] p-3 shadow-[var(--v0-shadow)] backdrop-blur-2xl lg:p-4">
          <div className="overflow-hidden rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-strong)] shadow-[var(--v0-shadow)]">
            <div className="flex flex-wrap items-center gap-3 border-b border-[color:var(--v0-border)] px-5 py-4 lg:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[color:var(--v0-text-2)]">
                  {localeCopy.workspaceBadge}
                </span>
                <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-3 py-1 text-[11px] font-semibold text-[color:var(--v0-text-2)]">
                  {categoryValue ?? tool.category}
                </span>
                <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-3 py-1 text-[11px] font-semibold text-[color:var(--v0-text-2)]">
                  {tool.default_model}
                </span>
              </div>
            </div>

            <div className="grid xl:grid-cols-[400px_minmax(0,1fr)]">
              <form className="border-b border-[color:var(--v0-border)] p-5 xl:border-b-0 xl:border-r xl:border-[color:var(--v0-border)] lg:p-6" onSubmit={submit}>
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[color:var(--v0-text-3)]">{execution.inputTitle}</p>
                    <h3 className="text-lg font-semibold text-[color:var(--v0-text)]">{localeCopy.uploadSettingsTitle}</h3>
                    <p className="text-sm leading-7 text-[color:var(--v0-text-2)]">{workspace.fileHint}</p>
                  </div>

                  {isImageTool ? (
                    <div className="grid gap-5">
                      <label className="grid gap-2 text-sm font-medium text-[color:var(--v0-text-2)]">
                        <span>{workspace.fileLabel}</span>
                        <div className="relative">
                          <input
                            type="file"
                            accept="image/*"
                            className="v0-input cursor-pointer file:mr-4 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-zinc-950"
                            onChange={handleFileChange}
                          />
                          <ImagePlus className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--v0-text-3)]" />
                        </div>
                      </label>

                      {workspace.promptLabel ? (
                        <label className="grid gap-2 text-sm font-medium text-[color:var(--v0-text-2)]">
                          <span>{workspace.promptLabel}</span>
                          <textarea
                            value={prompt}
                            onChange={(event) => setPrompt(event.target.value)}
                            className="v0-input min-h-[136px] resize-none"
                            placeholder={workspace.promptPlaceholder ?? execution.promptPlaceholder}
                          />
                        </label>
                      ) : null}

                      {workspace.promptHint ? <p className="text-sm leading-7 text-[color:var(--v0-text-3)]">{workspace.promptHint}</p> : null}

                      {isMagicEraser ? (
                        inputAsset ? (
                          <MagicEraserMaskEditor
                            locale={locale}
                            asset={inputAsset}
                            value={magicEraserMask}
                            onChange={setMagicEraserMask}
                          />
                        ) : (
                          <div className="rounded-[24px] border border-dashed border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4 text-sm leading-7 text-[color:var(--v0-text-3)]">
                            {localeCopy.maskPlaceholder}
                          </div>
                        )
                      ) : null}

                      {workspace.option ? (
                        <div className="grid gap-3">
                          <p className="text-sm font-medium text-[color:var(--v0-text-2)]">{workspace.option.label}</p>
                          <div className="flex flex-wrap gap-2">
                            {workspace.option.choices.map((choice) => (
                              <button
                                key={choice.value}
                                type="button"
                                className={[
                                  "rounded-full border px-4 py-2 text-xs font-semibold transition",
                                  optionValue === choice.value
                                    ? "border-[color:var(--v0-border)] bg-[color:var(--v0-accent)] text-[color:var(--v0-accent-dark)]"
                                    : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] text-[color:var(--v0-text-2)] hover:bg-[color:var(--v0-panel)]",
                                ].join(" ")}
                                onClick={() => setOptionValue(choice.value)}
                              >
                                {choice.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <div className="rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">{workspace.compareTitle}</p>
                          <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-1 text-[11px] font-semibold text-[color:var(--v0-text-2)]">
                            {inputAsset ? localeCopy.loaded : localeCopy.waiting}
                          </span>
                        </div>
                        <div className="mt-4">
                          {inputAsset ? (
                            <AssetCard src={inputAsset} alt={workspace.compareTitle} muted className="rounded-[20px]" />
                          ) : (
                            <div className="grid min-h-[220px] place-items-center rounded-[20px] border border-dashed border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-5 py-10 text-center text-sm leading-7 text-[color:var(--v0-text-3)]">
                              {workspace.resultEmpty}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} className="v0-input min-h-[260px] resize-none" placeholder={execution.promptPlaceholder} required />
                      <p className="text-sm leading-7 text-[color:var(--v0-text-3)]">{execution.promptHint}</p>
                    </div>
                  )}
                </div>

                {combinedError ? <p className="mt-5 rounded-[18px] border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{combinedError}</p> : null}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button type="submit" disabled={isStreaming} className="v0-btn v0-btn-primary v0-shimmer disabled:cursor-not-allowed disabled:opacity-65">
                    {isStreaming ? execution.submitRunning : execution.submitIdle}
                    <Sparkles className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-[color:var(--v0-text-3)]">
                    {isMagicEraser
                      ? hasMaskSelection
                        ? localeCopy.maskReadyHint
                        : localeCopy.promptOnlyHint
                      : localeCopy.resultReadyHint}
                  </span>
                </div>
              </form>

              <div className="p-5 lg:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[color:var(--v0-text-3)]">{workspace.resultTitle}</p>
                    <p className="mt-2 text-sm leading-7 text-[color:var(--v0-text-2)]">
                      {localeCopy.resultDescription}
                    </p>
                  </div>
                  <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-3 py-1.5 text-xs font-semibold text-[color:var(--v0-text-2)]">
                    {isStreaming ? execution.submitRunning : execution.submitIdle}
                  </span>
                </div>

                {isImageTool ? (
                  <div data-testid="tool-output" className="mt-5 grid gap-4">
                    {primaryOutput ? (
                      <>
                        <div className={["relative overflow-hidden rounded-[30px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)]", isStreaming ? "animate-pulse" : ""].join(" ")}>
                          <div className="relative aspect-[1.28/0.92]">
                            <Image
                              loader={passthroughLoader}
                              unoptimized
                              src={primaryOutput.url}
                              alt={workspace.resultTitle}
                              fill
                              sizes="(max-width: 1024px) 100vw, 60vw"
                              className="object-cover"
                            />
                            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.02)_0%,rgba(5,7,11,0.12)_32%,rgba(5,7,11,0.74)_100%)]" />
                            <div className="absolute left-4 top-4 rounded-full border border-emerald-400/18 bg-emerald-400/12 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-emerald-100">
                              {localeCopy.outputBadge}
                            </div>
                          </div>
                        </div>

                        <div className="grid gap-4 lg:grid-cols-[0.78fr_1.22fr]">
                          <div className="rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4">
                            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.inputReferenceTitle}</p>
                            <div className="mt-4">
                              {inputAsset ? (
                                <AssetCard src={inputAsset} alt={workspace.compareTitle} muted className="rounded-[20px]" />
                              ) : (
                                <div className="grid min-h-[220px] place-items-center rounded-[20px] border border-dashed border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-4 py-6 text-center text-sm leading-7 text-[color:var(--v0-text-3)]">
                                  {workspace.resultEmpty}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="grid gap-4">
                            <div className="rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4">
                              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.downloadLaneTitle}</p>
                              <div className="mt-4 flex flex-wrap gap-3">
                                <a href={primaryOutput.url} download={primaryOutput.filename ?? `${tool.slug}-result.png`} className="v0-btn v0-btn-primary">
                                  {workspace.downloadLabel}
                                  <Download className="h-4 w-4" />
                                </a>
                                {outputAssets.length > 1 ? (
                                  <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-2 text-xs font-semibold text-[color:var(--v0-text-2)]">
                                    +{outputAssets.length - 1} {localeCopy.extraResultsLabel(outputAssets.length - 1)}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            <div className="rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4">
                              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.reviewNoteTitle}</p>
                              <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">
                                {localeCopy.reviewNoteDescription}
                              </p>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <ToolPlaceholderStage tool={tool} locale={locale} />
                    )}
                  </div>
                ) : (
                  <pre data-testid="tool-output" className="mt-5 min-h-[320px] overflow-auto whitespace-pre-wrap rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-5 text-sm leading-7 text-[color:var(--v0-text)]">
                    {output || execution.outputWaiting}
                  </pre>
                )}
              </div>
            </div>

            <div className="border-t border-[color:var(--v0-border)] px-4 py-4 lg:px-6">
              <div className="flex flex-wrap gap-2">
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
                  helper={usage?.image_count ? localeCopy.outputImageCountLabel(usage.image_count) : null}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
