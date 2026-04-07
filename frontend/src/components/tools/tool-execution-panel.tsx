"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { Download, ImagePlus, Sparkles } from "lucide-react";
import { type ChangeEvent, type FormEvent, type SetStateAction, useEffect, useState } from "react";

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
      "group overflow-hidden rounded-[28px] border transition-all duration-300",
      muted
        ? "border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] hover:border-[color:var(--v0-border-strong)]"
        : "border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel)] shadow-md hover:shadow-lg",
      className,
    ].filter(Boolean).join(" ")}>
      <div className="relative aspect-square overflow-hidden">
        <Image
          loader={passthroughLoader}
          unoptimized
          src={src.url}
          alt={alt}
          width={width}
          height={height}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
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
    <div className="v0-metric min-w-[140px] flex-1 rounded-[18px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-3 transition-all hover:border-[color:var(--v0-border-strong)] hover:bg-[color:var(--v0-panel)]">
      <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{label}</p>
      <p className="mt-1.5 break-all text-sm font-bold text-[color:var(--v0-text)]">{value}</p>
      {helper ? <p className="mt-1.5 text-xs text-[color:var(--v0-text-3)]">{helper}</p> : null}
    </div>
  );
}

type ToolExecutionLocaleCopyValue = (typeof toolExecutionLocaleCopy)[Locale];

interface WorkspaceControlPanelProps {
  locale: Locale;
  execution: ReturnType<typeof getLocaleMessages>["execution"];
  workspace: ToolWorkspaceCopy;
  localeCopy: ToolExecutionLocaleCopyValue;
  isImageTool: boolean;
  isMagicEraser: boolean;
  inputAsset: ToolAssetInput | null;
  prompt: string;
  optionValue: string;
  magicEraserMask: MagicEraserMaskDefinition;
  hasMaskSelection: boolean;
  isStreaming: boolean;
  combinedError: string | null;
  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  handleFileChange: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  setPromptValue: (value: string) => void;
  setOptionValueState: (value: string) => void;
  setMagicEraserMaskValue: (value: SetStateAction<MagicEraserMaskDefinition>) => void;
}

function WorkspaceControlPanel({
  locale,
  execution,
  workspace,
  localeCopy,
  isImageTool,
  isMagicEraser,
  inputAsset,
  prompt,
  optionValue,
  magicEraserMask,
  hasMaskSelection,
  isStreaming,
  combinedError,
  submit,
  handleFileChange,
  setPromptValue,
  setOptionValueState,
  setMagicEraserMaskValue,
}: WorkspaceControlPanelProps) {
  return (
    <form className="border-b border-[color:var(--v0-border)] bg-gradient-to-br from-[color:var(--v0-panel-strong)] to-[color:var(--v0-panel)] p-6 xl:border-b-0 xl:border-r xl:border-[color:var(--v0-border)] lg:p-7" onSubmit={submit}>
      <div className="space-y-6">
        <div className="space-y-3">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[color:var(--v0-text-3)]">{execution.inputTitle}</p>
          <h3 className="text-xl font-bold text-[color:var(--v0-text)]">{localeCopy.uploadSettingsTitle}</h3>
          <p className="text-sm leading-7 text-[color:var(--v0-text-2)]">{workspace.fileHint}</p>
        </div>

        {isImageTool ? (
          <div className="grid gap-6">
            <label className="grid gap-3 text-sm font-semibold text-[color:var(--v0-text-2)]">
              <span>{workspace.fileLabel}</span>
              <div className="group relative">
                <input
                  type="file"
                  accept="image/*"
                  className="v0-input cursor-pointer transition-all file:mr-4 file:rounded-full file:border-0 file:bg-gradient-to-r file:from-cyan-500 file:to-blue-500 file:px-5 file:py-2.5 file:text-sm file:font-bold file:text-white file:shadow-md file:transition-all hover:file:scale-105 hover:file:shadow-lg"
                  onChange={(event) => {
                    void handleFileChange(event);
                  }}
                />
                <ImagePlus className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[color:var(--v0-text-3)] transition-colors group-hover:text-cyan-400" />
              </div>
            </label>

            {workspace.promptLabel ? (
              <label className="grid gap-3 text-sm font-semibold text-[color:var(--v0-text-2)]">
                <span>{workspace.promptLabel}</span>
                <textarea
                  value={prompt}
                  onChange={(event) => setPromptValue(event.target.value)}
                  className="v0-input min-h-[136px] resize-none transition-all focus:ring-2 focus:ring-cyan-400/50"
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
                  onChange={setMagicEraserMaskValue}
                />
              ) : (
                <div className="rounded-[24px] border border-dashed border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-5 text-sm leading-7 text-[color:var(--v0-text-3)]">
                  {localeCopy.maskPlaceholder}
                </div>
              )
            ) : null}

            {workspace.option ? (
              <div className="grid gap-4">
                <p className="text-sm font-semibold text-[color:var(--v0-text-2)]">{workspace.option.label}</p>
                <div className="flex flex-wrap gap-2.5">
                  {workspace.option.choices.map((choice) => (
                    <button
                      key={choice.value}
                      type="button"
                      className={[
                        "rounded-full border px-5 py-2.5 text-xs font-bold transition-all duration-200",
                        optionValue === choice.value
                          ? "border-cyan-400/50 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-300 shadow-md scale-105"
                          : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] text-[color:var(--v0-text-2)] hover:border-[color:var(--v0-border-strong)] hover:bg-[color:var(--v0-panel)] hover:scale-105",
                      ].join(" ")}
                      onClick={() => setOptionValueState(choice.value)}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-5">
            <textarea
              value={prompt}
              onChange={(event) => setPromptValue(event.target.value)}
              className="v0-input min-h-[260px] resize-none transition-all focus:ring-2 focus:ring-cyan-400/50"
              placeholder={execution.promptPlaceholder}
              required
            />
            <p className="text-sm leading-7 text-[color:var(--v0-text-3)]">{execution.promptHint}</p>
          </div>
        )}
      </div>

      {combinedError ? (
        <div role="alert" className="mt-6 animate-in slide-in-from-top-2 rounded-[20px] border border-red-400/30 bg-gradient-to-br from-red-500/20 to-red-600/10 px-5 py-4 text-sm font-medium text-red-200 shadow-lg">
          {combinedError}
        </div>
      ) : null}

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={isStreaming}
          className="v0-btn v0-btn-primary v0-shimmer group relative overflow-hidden transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-65 hover:scale-105 hover:shadow-lg"
        >
          {isStreaming ? (
            <>
              <span className="animate-pulse">{execution.submitRunning}</span>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
            </>
          ) : (
            <>
              {execution.submitIdle}
              <Sparkles className="h-4 w-4 transition-transform group-hover:scale-110" />
            </>
          )}
        </button>
        <span className="text-sm font-medium text-[color:var(--v0-text-3)]" aria-live="polite">
          {isMagicEraser
            ? hasMaskSelection
              ? localeCopy.maskReadyHint
              : localeCopy.promptOnlyHint
            : localeCopy.resultReadyHint}
        </span>
      </div>
    </form>
  );
}

interface WorkspaceResultPanelProps {
  tool: ToolDetail;
  execution: ReturnType<typeof getLocaleMessages>["execution"];
  workspace: ToolWorkspaceCopy;
  localeCopy: ToolExecutionLocaleCopyValue;
  isImageTool: boolean;
  isStreaming: boolean;
  inputAsset: ToolAssetInput | null;
  primaryOutput: ToolAssetInput | null;
  outputAssets: ToolAssetInput[];
  output: string;
}

function WorkspaceResultPanel({
  tool,
  execution,
  workspace,
  localeCopy,
  isImageTool,
  isStreaming,
  inputAsset,
  primaryOutput,
  outputAssets,
  output,
}: WorkspaceResultPanelProps) {
  return (
    <div className="bg-gradient-to-br from-[color:var(--v0-panel)] to-[color:var(--v0-panel-strong)] p-6 lg:p-7">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[color:var(--v0-text-3)]">{workspace.resultTitle}</p>
        <span className={[
          "rounded-full border px-4 py-2 text-xs font-bold transition-all",
          isStreaming
            ? "animate-pulse border-cyan-400/50 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-300"
            : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] text-[color:var(--v0-text-2)]"
        ].join(" ")}>
          {isStreaming ? execution.submitRunning : execution.submitIdle}
        </span>
      </div>

      {isImageTool ? (
        <div data-testid="tool-output" className="mt-6 grid gap-5">
          <div className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-5 shadow-sm transition-all hover:shadow-md">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.inputPreviewTitle}</p>
                <span className={[
                  "rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
                  inputAsset
                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                    : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] text-[color:var(--v0-text-3)]"
                ].join(" ")}>
                  {inputAsset ? localeCopy.loaded : localeCopy.waiting}
                </span>
              </div>
              <div className="mt-5">
                {inputAsset ? (
                  <AssetCard src={inputAsset} alt={localeCopy.inputPreviewTitle} muted className="rounded-[24px] transition-transform hover:scale-[1.02]" />
                ) : (
                  <div className="grid min-h-[280px] place-items-center rounded-[24px] border border-dashed border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-4 py-6 text-center text-sm leading-7 text-[color:var(--v0-text-3)]">
                    {localeCopy.inputEmpty}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-5 shadow-sm transition-all hover:shadow-md">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.outputPreviewTitle}</p>
                <span className={[
                  "rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
                  primaryOutput
                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                    : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] text-[color:var(--v0-text-3)]"
                ].join(" ")}>
                  {primaryOutput ? localeCopy.loaded : localeCopy.waiting}
                </span>
              </div>
              <div className="mt-5">
                {primaryOutput ? (
                  <div className={["relative overflow-hidden rounded-[24px] border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel)] shadow-md transition-all hover:scale-[1.02]", isStreaming ? "animate-pulse" : ""].join(" ")}>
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
                      <span className="absolute left-4 top-4 rounded-full border border-emerald-400/30 bg-emerald-400/20 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.18em] text-emerald-100 shadow-lg backdrop-blur-sm">
                        {localeCopy.outputBadge}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="grid min-h-[280px] place-items-center rounded-[24px] border border-dashed border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-4 py-6 text-center text-sm leading-7 text-[color:var(--v0-text-3)]">
                    {localeCopy.outputEmpty}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-5 rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-5 shadow-sm lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.downloadLaneTitle}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {primaryOutput ? (
                  <a
                    href={primaryOutput.url}
                    download={primaryOutput.filename ?? `${tool.slug}-result.png`}
                    className="v0-btn v0-btn-primary group transition-all hover:scale-105 hover:shadow-lg"
                  >
                    {workspace.downloadLabel}
                    <Download className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
                  </a>
                ) : null}
                {outputAssets.length > 1 ? (
                  <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-4 py-2.5 text-xs font-bold text-[color:var(--v0-text-2)]">
                    +{outputAssets.length - 1} {localeCopy.extraResultsLabel(outputAssets.length - 1)}
                  </span>
                ) : null}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{localeCopy.reviewNoteTitle}</p>
              <p className="mt-4 text-sm leading-7 text-[color:var(--v0-text-2)]">{localeCopy.reviewNoteDescription}</p>
            </div>
          </div>
        </div>
      ) : (
        <pre data-testid="tool-output" className="mt-6 min-h-[320px] overflow-auto whitespace-pre-wrap rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-6 text-sm leading-7 text-[color:var(--v0-text)] shadow-inner">
          {output || execution.outputWaiting}
        </pre>
      )}
    </div>
  );
}

interface WorkspaceMetricsPanelProps {
  execution: ReturnType<typeof getLocaleMessages>["execution"];
  localeCopy: ToolExecutionLocaleCopyValue;
  requestId: string | null;
  latencyMs: number | null;
  usage: ToolExecutionSnapshot["usage"];
  providerTrace: ToolExecutionSnapshot["providerTrace"];
}

function WorkspaceMetricsPanel({
  execution,
  localeCopy,
  requestId,
  latencyMs,
  usage,
  providerTrace,
}: WorkspaceMetricsPanelProps) {
  return (
    <div className="border-t border-[color:var(--v0-border)] bg-gradient-to-r from-[color:var(--v0-panel-strong)] to-[color:var(--v0-panel)] px-5 py-5 lg:px-7">
      <div className="flex flex-wrap gap-3">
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
  );
}

export function ToolExecutionPanel({
  locale,
  tool,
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
    <div className="v0-gradient-border v0-workbench-grid rounded-[36px] border border-[color:var(--v0-border-strong)] p-4 shadow-[0_12px_48px_-12px_rgba(0,0,0,0.3)] backdrop-blur-3xl transition-all duration-300 hover:shadow-[0_16px_64px_-16px_rgba(0,0,0,0.4)] lg:p-5">
      <div className="overflow-hidden rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-strong)] shadow-[0_8px_32px_-8px_rgba(0,0,0,0.2)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[color:var(--v0-border)] bg-gradient-to-r from-[color:var(--v0-panel-strong)] to-[color:var(--v0-panel)] px-6 py-5 lg:px-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-[color:var(--v0-border-strong)] bg-gradient-to-br from-purple-500/10 to-blue-500/10 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.18em] text-purple-300 shadow-sm">
              {localeCopy.workspaceBadge}
            </span>
            <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-1.5 text-[11px] font-bold text-[color:var(--v0-text-2)]">
              {categoryValue ?? tool.category}
            </span>
            <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-1.5 text-[11px] font-bold text-[color:var(--v0-text-2)]">
              {tool.default_model}
            </span>
          </div>
        </div>

        <div className="grid xl:grid-cols-[430px_minmax(0,1fr)]">
          <WorkspaceControlPanel
            locale={locale}
            execution={execution}
            workspace={workspace}
            localeCopy={localeCopy}
            isImageTool={isImageTool}
            isMagicEraser={isMagicEraser}
            inputAsset={inputAsset}
            prompt={prompt}
            optionValue={optionValue}
            magicEraserMask={magicEraserMask}
            hasMaskSelection={hasMaskSelection}
            isStreaming={isStreaming}
            combinedError={combinedError}
            submit={submit}
            handleFileChange={handleFileChange}
            setPromptValue={setPromptValue}
            setOptionValueState={setOptionValueState}
            setMagicEraserMaskValue={setMagicEraserMaskValue}
          />

          <WorkspaceResultPanel
            tool={tool}
            execution={execution}
            workspace={workspace}
            localeCopy={localeCopy}
            isImageTool={isImageTool}
            isStreaming={isStreaming}
            inputAsset={inputAsset}
            primaryOutput={primaryOutput}
            outputAssets={outputAssets}
            output={output}
          />
        </div>

        <WorkspaceMetricsPanel
          execution={execution}
          localeCopy={localeCopy}
          requestId={requestId}
          latencyMs={latencyMs}
          usage={usage}
          providerTrace={providerTrace}
        />
      </div>
    </div>
  );
}
