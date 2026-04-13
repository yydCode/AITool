"use client";

import Image, { type ImageLoaderProps } from "next/image";
import { type Dispatch, type PointerEvent, type SetStateAction, useMemo, useRef, useState } from "react";

import type { ToolAssetInput } from "@/types/contracts";
import type { Locale } from "@/types/marketing";
import type {
  MagicEraserMaskDefinition,
  MagicEraserMaskRectangle,
  NormalizedMaskPoint,
} from "@/types/magic-eraser-mask";
import {
  DEFAULT_MAGIC_ERASER_BRUSH_SIZE_PX,
  appendPointToMaskStroke,
  createMaskRectangle,
  createMaskStroke,
  hasMagicEraserMask,
  normalizeMaskPoint,
  toNormalizedBrushWidth,
} from "@/lib/magic-eraser-mask";

const passthroughLoader = ({ src }: ImageLoaderProps) => src;

type MaskMode = "brush" | "box";

interface MagicEraserMaskEditorProps {
  locale: Locale;
  asset: ToolAssetInput;
  value: MagicEraserMaskDefinition;
  onChange: Dispatch<SetStateAction<MagicEraserMaskDefinition>>;
}

interface ActiveBoxDraft {
  id: string;
  start: NormalizedMaskPoint;
}

const maskEditorLocaleCopy: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    brush: string;
    box: string;
    brushSize: string;
    undo: string;
    clear: string;
    ready: string;
    idle: string;
    hint: string;
  }
> = {
  en: {
    title: "Erase area",
    subtitle: "Use brush or box selection. White masked regions are the only areas that should be removed and rebuilt.",
    brush: "Brush",
    box: "Box",
    brushSize: "Brush size",
    undo: "Undo",
    clear: "Clear",
    ready: "Mask ready",
    idle: "No mask yet",
    hint: "Start with a box for the rough region, then refine edges like hair, fabric, and table borders with the brush.",
  },
  "zh-CN": {
    title: "消除范围",
    subtitle: "支持涂抹和框选。白色遮罩区域表示会被局部移除并重建，其他区域尽量保持原图不变。",
    brush: "涂抹",
    box: "框选",
    brushSize: "笔刷大小",
    undo: "撤销一步",
    clear: "清空选区",
    ready: "已选择范围",
    idle: "未选择范围",
    hint: "建议先框出大致区域，再用涂抹补细节。头发、衣角、桌边这类复杂边缘可以用小笔刷补齐。",
  },
  fr: {
    title: "Zone d’effacement",
    subtitle: "Utilisez le pinceau ou la sélection par cadre. Les zones blanches du masque sont les seules qui seront supprimées et reconstruites.",
    brush: "Pinceau",
    box: "Cadre",
    brushSize: "Taille du pinceau",
    undo: "Annuler",
    clear: "Effacer",
    ready: "Masque prêt",
    idle: "Aucun masque",
    hint: "Commencez par un cadre pour la zone globale, puis affinez les bords (cheveux, tissu, contours) avec le pinceau.",
  },
  es: {
    title: "Área de borrado",
    subtitle: "Usa brocha o selección por caja. Las zonas blancas de la máscara son las únicas que se eliminarán y reconstruirán.",
    brush: "Brocha",
    box: "Caja",
    brushSize: "Tamaño de brocha",
    undo: "Deshacer",
    clear: "Limpiar",
    ready: "Máscara lista",
    idle: "Sin máscara",
    hint: "Empieza con una caja para el área general y luego refina bordes como pelo, tela y contornos con la brocha.",
  },
};

/**
 * Magic Eraser 的局部选区编辑器。
 *
 * 这个组件只负责交互与可视化，不直接生成 `mask_asset`，
 * 这样可以把“用户如何选区”和“如何导出遮罩文件”两件事拆开维护。
 */
export function MagicEraserMaskEditor({
  locale,
  asset,
  value,
  onChange,
}: MagicEraserMaskEditorProps) {
  const [mode, setMode] = useState<MaskMode>("brush");
  const [brushSizePx, setBrushSizePx] = useState(DEFAULT_MAGIC_ERASER_BRUSH_SIZE_PX);
  const [draftRectangle, setDraftRectangle] = useState<MagicEraserMaskRectangle | null>(null);
  const strokeIdRef = useRef<string | null>(null);
  const boxDraftRef = useRef<ActiveBoxDraft | null>(null);
  const sequenceRef = useRef(0);

  const viewportWidth = asset.width ?? 1200;
  const viewportHeight = asset.height ?? 1200;
  const hasSelection = hasMagicEraserMask(value);

  const helperCopy = useMemo(() => maskEditorLocaleCopy[locale], [locale]);

  const nextShapeId = (): string => {
    sequenceRef.current += 1;
    return `mask-shape-${sequenceRef.current}`;
  };

  /**
   * 统一把指针位置映射到遮罩坐标。
   *
   * 所有模式都复用这套坐标归一化逻辑，避免不同交互模式计算不一致。
   */
  const readPointFromEvent = (event: PointerEvent<HTMLDivElement>): NormalizedMaskPoint => {
    const rect = event.currentTarget.getBoundingClientRect();
    return normalizeMaskPoint(event.clientX, event.clientY, rect);
  };

  const beginBrushStroke = (event: PointerEvent<HTMLDivElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    const point = normalizeMaskPoint(event.clientX, event.clientY, rect);
    const stroke = createMaskStroke(
      nextShapeId(),
      point,
      toNormalizedBrushWidth(brushSizePx, rect.width, rect.height),
    );

    strokeIdRef.current = stroke.id;
    onChange((previous) => ({
      shapes: [...previous.shapes, stroke],
    }));
  };

  const extendBrushStroke = (event: PointerEvent<HTMLDivElement>): void => {
    const strokeId = strokeIdRef.current;
    if (!strokeId) {
      return;
    }

    const point = readPointFromEvent(event);
    onChange((previous) => ({
      shapes: previous.shapes.map((shape) => {
        if (shape.kind !== "stroke" || shape.id !== strokeId) {
          return shape;
        }
        return appendPointToMaskStroke(shape, point);
      }),
    }));
  };

  const beginBoxSelection = (event: PointerEvent<HTMLDivElement>): void => {
    const start = readPointFromEvent(event);
    boxDraftRef.current = {
      id: nextShapeId(),
      start,
    };
    setDraftRectangle(createMaskRectangle(boxDraftRef.current.id, start, start));
  };

  const extendBoxSelection = (event: PointerEvent<HTMLDivElement>): void => {
    if (!boxDraftRef.current) {
      return;
    }

    setDraftRectangle(
      createMaskRectangle(boxDraftRef.current.id, boxDraftRef.current.start, readPointFromEvent(event)),
    );
  };

  const finishBoxSelection = (event: PointerEvent<HTMLDivElement>): void => {
    if (!boxDraftRef.current) {
      return;
    }

    const rectangle = createMaskRectangle(
      boxDraftRef.current.id,
      boxDraftRef.current.start,
      readPointFromEvent(event),
    );
    boxDraftRef.current = null;
    setDraftRectangle(null);

    if (!rectangle) {
      return;
    }

    onChange((previous) => ({
      shapes: [...previous.shapes, rectangle],
    }));
  };

  /**
   * 用统一的 pointer 事件同时兼容鼠标、触控笔和触屏。
   */
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    if (mode === "brush") {
      beginBrushStroke(event);
      return;
    }

    beginBoxSelection(event);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (mode === "brush") {
      extendBrushStroke(event);
      return;
    }

    extendBoxSelection(event);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>): void => {
    if (mode === "brush") {
      strokeIdRef.current = null;
    } else {
      finishBoxSelection(event);
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerCancel = (event: PointerEvent<HTMLDivElement>): void => {
    strokeIdRef.current = null;
    boxDraftRef.current = null;
    setDraftRectangle(null);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleUndo = (): void => {
    onChange((previous) => ({
      shapes: previous.shapes.slice(0, -1),
    }));
  };

  const handleClear = (): void => {
    onChange({ shapes: [] });
    setDraftRectangle(null);
    strokeIdRef.current = null;
    boxDraftRef.current = null;
  };

  return (
    <section className="rounded-[20px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[color:var(--v0-text)]">{helperCopy.title}</p>
          <p className="mt-1.5 text-[11px] leading-5 text-[color:var(--v0-text-2)]">{helperCopy.subtitle}</p>
        </div>
        <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-2.5 py-1 text-[10px] font-semibold text-[color:var(--v0-text-2)]">
          {hasSelection ? helperCopy.ready : helperCopy.idle}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={[
            "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
            mode === "brush"
              ? "border-[color:var(--v0-border)] bg-[color:var(--v0-accent)] text-[color:var(--v0-accent-dark)]"
              : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] text-[color:var(--v0-text-2)] hover:bg-[color:var(--v0-panel-muted)]",
          ].join(" ")}
          onClick={() => setMode("brush")}
        >
          {helperCopy.brush}
        </button>
        <button
          type="button"
          className={[
            "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
            mode === "box"
              ? "border-[color:var(--v0-border)] bg-[color:var(--v0-accent)] text-[color:var(--v0-accent-dark)]"
              : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] text-[color:var(--v0-text-2)] hover:bg-[color:var(--v0-panel-muted)]",
          ].join(" ")}
          onClick={() => setMode("box")}
        >
          {helperCopy.box}
        </button>
        <button
          type="button"
          className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-1.5 text-[11px] font-semibold text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] disabled:cursor-not-allowed disabled:opacity-45"
          onClick={handleUndo}
          disabled={!hasSelection}
        >
          {helperCopy.undo}
        </button>
        <button
          type="button"
          className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-1.5 text-[11px] font-semibold text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] disabled:cursor-not-allowed disabled:opacity-45"
          onClick={handleClear}
          disabled={!hasSelection && !draftRectangle}
        >
          {helperCopy.clear}
        </button>
      </div>

      <div className="mt-3 grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">
            {helperCopy.brushSize}
          </label>
          <input
            type="range"
            min="16"
            max="120"
            step="4"
            value={brushSizePx}
            onChange={(event) => setBrushSizePx(Number(event.target.value))}
            className="h-2 w-full max-w-xs cursor-pointer accent-[color:var(--v0-accent)]"
          />
          <span className="rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-2.5 py-1 text-[10px] font-semibold text-[color:var(--v0-text-2)]">
            {brushSizePx}px
          </span>
        </div>

        <div
          className="relative mx-auto w-full max-w-[248px] overflow-hidden rounded-[18px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] touch-none"
          style={{ aspectRatio: `${viewportWidth} / ${viewportHeight}` }}
        >
          <Image
            loader={passthroughLoader}
            unoptimized
            src={asset.url}
            alt={`${helperCopy.title} preview`}
            fill
            sizes="(max-width: 1024px) 100vw, 480px"
            className="object-cover"
            draggable={false}
          />
          <div
            className="absolute inset-0 cursor-crosshair"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
          />
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox={`0 0 ${viewportWidth} ${viewportHeight}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {value.shapes.map((shape) => {
              if (shape.kind === "rectangle") {
                return (
                  <rect
                    key={shape.id}
                    x={shape.x * viewportWidth}
                    y={shape.y * viewportHeight}
                    width={shape.width * viewportWidth}
                    height={shape.height * viewportHeight}
                    fill="rgba(255,255,255,0.34)"
                    stroke="rgba(255,255,255,0.92)"
                    strokeWidth={2}
                  />
                );
              }

              return (
                <polyline
                  key={shape.id}
                  points={shape.points
                    .map((point) => `${point.x * viewportWidth},${point.y * viewportHeight}`)
                    .join(" ")}
                  fill="none"
                  stroke="rgba(255,255,255,0.92)"
                  strokeWidth={Math.max(
                    2,
                    shape.normalizedWidth * Math.min(viewportWidth, viewportHeight),
                  )}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {draftRectangle ? (
              <rect
                x={draftRectangle.x * viewportWidth}
                y={draftRectangle.y * viewportHeight}
                width={draftRectangle.width * viewportWidth}
                height={draftRectangle.height * viewportHeight}
                fill="rgba(255,255,255,0.26)"
                stroke="rgba(255,255,255,0.96)"
                strokeDasharray="10 6"
                strokeWidth={2}
              />
            ) : null}
          </svg>
        </div>

        <p className="text-[11px] leading-5 text-[color:var(--v0-text-3)]">{helperCopy.hint}</p>
      </div>
    </section>
  );
}
