"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { Download, ImagePlus, Sparkles } from "lucide-react";
import { type ChangeEvent, type FormEvent, useState } from "react";

import { MagicEraserMaskEditor } from "@/components/tools/magic-eraser-mask-editor";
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
    inputPreviewTitle: string;
    outputPreviewTitle: string;
    inputEmpty: string;
    outputEmpty: string;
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
    inputPreviewTitle: "Input preview",
    outputPreviewTitle: "Output result",
    inputEmpty: "Upload an image to see the input preview.",
    outputEmpty: "Run the tool and your output will appear here.",
    downloadLaneTitle: "Download lane",
    reviewNoteTitle: "Review note",
    reviewNoteDescription: "Check the edge quality, local texture, and overall blend before downloading or moving to the next tool.",
    extraResultsLabel: (count) => `more result${count > 1 ? "s" : ""}`,
    outputImageCountLabel: (count) => `${count} output image${count > 1 ? "s" : ""}`,
  },
  "zh-CN": {
    inputBadge: "输入",
    outputBadge: "输出",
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
    inputPreviewTitle: "输入预览",
    outputPreviewTitle: "输出结果",
    inputEmpty: "上传图片后会在这里显示输入预览。",
    outputEmpty: "点击运行工具后，这里会显示处理结果。",
    downloadLaneTitle: "下载区域",
    reviewNoteTitle: "检查建议",
    reviewNoteDescription: "先看主体边缘、局部纹理和背景融合，再决定是否下载或切换到下一步工具。",
    extraResultsLabel: () => "个额外结果",
    outputImageCountLabel: (count) => `${count} 张输出`,
  },
  fr: {
    inputBadge: "Entrée",
    outputBadge: "Sortie",
    workspaceBadge: "Espace de travail",
    uploadSettingsTitle: "Import et paramètres",
    uploadRequiredError: "Importez une image avant d’exécuter l’outil.",
    maskBuildError: "Impossible de générer le masque d’effacement. Redessinez la sélection puis réessayez.",
    fileReadError: "Impossible de lire le fichier. Choisissez une autre image.",
    maskPlaceholder: "Après import, vous pouvez peindre ou tracer un cadre ici pour définir précisément la zone à supprimer.",
    loaded: "Chargé",
    waiting: "En attente",
    maskReadyHint: "Une sélection précise est prête, l’exécution priorisera la suppression locale dans la zone sélectionnée.",
    promptOnlyHint: "Sans masque, la suppression s’appuiera uniquement sur le prompt.",
    resultReadyHint: "Le résultat apparaîtra à droite après exécution.",
    inputPreviewTitle: "Aperçu d’entrée",
    outputPreviewTitle: "Résultat de sortie",
    inputEmpty: "Importez une image pour voir l’aperçu d’entrée.",
    outputEmpty: "Exécutez l’outil et le résultat apparaîtra ici.",
    downloadLaneTitle: "Zone de téléchargement",
    reviewNoteTitle: "Note de vérification",
    reviewNoteDescription: "Vérifiez la qualité des bords, la texture locale et le rendu global avant de télécharger ou passer à l’outil suivant.",
    extraResultsLabel: (count) => `résultat${count > 1 ? "s" : ""} supplémentaire${count > 1 ? "s" : ""}`,
    outputImageCountLabel: (count) => `${count} image${count > 1 ? "s" : ""} de sortie`,
  },
  es: {
    inputBadge: "Entrada",
    outputBadge: "Salida",
    workspaceBadge: "Espacio de trabajo",
    uploadSettingsTitle: "Subida y ajustes",
    uploadRequiredError: "Sube una imagen antes de ejecutar la herramienta.",
    maskBuildError: "No pudimos crear la máscara. Redibuja la selección e inténtalo de nuevo.",
    fileReadError: "No pudimos leer el archivo. Elige otra imagen.",
    maskPlaceholder: "Después de subir una imagen, puedes pintar o dibujar una caja aquí para definir el área exacta de borrado.",
    loaded: "Cargado",
    waiting: "En espera",
    maskReadyHint: "Hay una selección precisa lista, por lo que la ejecución priorizará la eliminación local dentro del área seleccionada.",
    promptOnlyHint: "Sin máscara, la eliminación dependerá solo del prompt.",
    resultReadyHint: "El resultado aparecerá a la derecha después de ejecutar.",
    inputPreviewTitle: "Vista previa de entrada",
    outputPreviewTitle: "Resultado de salida",
    inputEmpty: "Sube una imagen para ver la vista previa de entrada.",
    outputEmpty: "Ejecuta la herramienta y el resultado aparecerá aquí.",
    downloadLaneTitle: "Zona de descarga",
    reviewNoteTitle: "Nota de revisión",
    reviewNoteDescription: "Revisa bordes, textura local y mezcla general antes de descargar o pasar a la siguiente herramienta.",
    extraResultsLabel: (count) => `${count} resultado${count > 1 ? "s" : ""} extra`,
    outputImageCountLabel: (count) => `${count} imagen${count > 1 ? "es" : ""} de salida`,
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

                    </div>
                  ) : (
                    <div className="space-y-4">
                      <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} className="v0-input min-h-[260px] resize-none" placeholder={execution.promptPlaceholder} required />
                      <p className="text-sm leading-7 text-[color:var(--v0-text-3)]">{execution.promptHint}</p>
                    </div>
                  )}
                </div>

                {combinedError ? (
                  <p
                    role="alert"
                    className="mt-5 rounded-[18px] border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200"
                  >
                    {combinedError}
                  </p>
                ) : null}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button type="submit" disabled={isStreaming} className="v0-btn v0-btn-primary v0-shimmer disabled:cursor-not-allowed disabled:opacity-65">
                    {isStreaming ? execution.submitRunning : execution.submitIdle}
                    <Sparkles className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-[color:var(--v0-text-3)]" aria-live="polite">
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
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[color:var(--v0-text-3)]">{workspace.resultTitle}</p>
                  <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-3 py-1.5 text-xs font-semibold text-[color:var(--v0-text-2)]">
                    {isStreaming ? execution.submitRunning : execution.submitIdle}
                  </span>
                </div>

                {isImageTool ? (
                  <div data-testid="tool-output" className="mt-5 grid gap-4">
                    <div className="grid gap-4 xl:grid-cols-2">
                      <div className="rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.inputPreviewTitle}</p>
                          <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-1 text-[11px] font-semibold text-[color:var(--v0-text-2)]">
                            {inputAsset ? localeCopy.loaded : localeCopy.waiting}
                          </span>
                        </div>
                        <div className="mt-4">
                          {inputAsset ? (
                            <AssetCard src={inputAsset} alt={localeCopy.inputPreviewTitle} muted className="rounded-[20px]" />
                          ) : (
                            <div className="grid min-h-[280px] place-items-center rounded-[20px] border border-dashed border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-4 py-6 text-center text-sm leading-7 text-[color:var(--v0-text-3)]">
                              {localeCopy.inputEmpty}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.outputPreviewTitle}</p>
                          <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-1 text-[11px] font-semibold text-[color:var(--v0-text-2)]">
                            {primaryOutput ? localeCopy.loaded : localeCopy.waiting}
                          </span>
                        </div>
                        <div className="mt-4">
                          {primaryOutput ? (
                            <div className={["relative overflow-hidden rounded-[20px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)]", isStreaming ? "animate-pulse" : ""].join(" ")}>
                              <div className="relative aspect-square">
                                <Image
                                  loader={passthroughLoader}
                                  unoptimized
                                  src={primaryOutput.url}
                                  alt={workspace.resultTitle}
                                  fill
                                  sizes="(max-width: 1024px) 100vw, 50vw"
                                  className="object-cover"
                                />
                                <span className="absolute left-4 top-4 rounded-full border border-emerald-400/18 bg-emerald-400/12 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-emerald-100">
                                  {localeCopy.outputBadge}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="grid min-h-[280px] place-items-center rounded-[20px] border border-dashed border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-4 py-6 text-center text-sm leading-7 text-[color:var(--v0-text-3)]">
                              {localeCopy.outputEmpty}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4 lg:grid-cols-[1.2fr_0.8fr]">
                      <div>
                        <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.downloadLaneTitle}</p>
                        <div className="mt-4 flex flex-wrap gap-3">
                          {primaryOutput ? (
                            <a href={primaryOutput.url} download={primaryOutput.filename ?? `${tool.slug}-result.png`} className="v0-btn v0-btn-primary">
                              {workspace.downloadLabel}
                              <Download className="h-4 w-4" />
                            </a>
                          ) : null}
                          {outputAssets.length > 1 ? (
                            <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-2 text-xs font-semibold text-[color:var(--v0-text-2)]">
                              +{outputAssets.length - 1} {localeCopy.extraResultsLabel(outputAssets.length - 1)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div>
                        <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.reviewNoteTitle}</p>
                        <p className="mt-3 text-sm leading-7 text-[color:var(--v0-text-2)]">
                          {localeCopy.reviewNoteDescription}
                        </p>
                      </div>
                    </div>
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
