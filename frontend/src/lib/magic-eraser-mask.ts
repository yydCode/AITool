import type { ToolAssetInput } from "@/types/contracts";
import type {
  MagicEraserMaskDefinition,
  MagicEraserMaskRectangle,
  MagicEraserMaskStroke,
  NormalizedMaskPoint,
} from "@/types/magic-eraser-mask";

const _NORMALIZED_MIN = 0;
const _NORMALIZED_MAX = 1;
const _MIN_NORMALIZED_RECT_EDGE = 0.002;
const _MIN_NORMALIZED_BRUSH_WIDTH = 0.008;
const _MAX_NORMALIZED_BRUSH_WIDTH = 0.3;

/**
 * 默认笔刷大小使用预览层的像素值表达，便于和滑杆 UI 对齐。
 */
export const DEFAULT_MAGIC_ERASER_BRUSH_SIZE_PX = 44;

/**
 * 返回一个空遮罩定义。
 *
 * 独立成函数而不是直接内联常量，
 * 是为了避免 React state 复用同一个对象引用导致的误判。
 */
export function createEmptyMagicEraserMask(): MagicEraserMaskDefinition {
  return { shapes: [] };
}

/**
 * 判断当前是否已经选择了任何需要消除的区域。
 */
export function hasMagicEraserMask(definition: MagicEraserMaskDefinition): boolean {
  return definition.shapes.length > 0;
}

/**
 * 把指针位置转换为 0-1 归一化坐标，并裁剪到合法范围内。
 *
 * 这样无论用户是在桌面还是手机上编辑，导出的遮罩都会映射回同一张原图。
 */
export function normalizeMaskPoint(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, "left" | "top" | "width" | "height">,
): NormalizedMaskPoint {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: clampNormalizedValue((clientX - rect.left) / rect.width),
    y: clampNormalizedValue((clientY - rect.top) / rect.height),
  };
}

/**
 * 把当前 UI 笔刷大小换算成归一化宽度。
 *
 * 这里按预览短边做归一化，能在横图和竖图下都保持更接近的视觉手感。
 */
export function toNormalizedBrushWidth(
  brushSizePx: number,
  stageWidth: number,
  stageHeight: number,
): number {
  const shorterEdge = Math.min(stageWidth, stageHeight);
  if (shorterEdge <= 0) {
    return _MIN_NORMALIZED_BRUSH_WIDTH;
  }

  return clampNumber(
    brushSizePx / shorterEdge,
    _MIN_NORMALIZED_BRUSH_WIDTH,
    _MAX_NORMALIZED_BRUSH_WIDTH,
  );
}

/**
 * 创建一条新的笔画。
 */
export function createMaskStroke(
  id: string,
  point: NormalizedMaskPoint,
  normalizedWidth: number,
): MagicEraserMaskStroke {
  return {
    id,
    kind: "stroke",
    points: [point],
    normalizedWidth,
  };
}

/**
 * 向已有笔画末尾追加一个点。
 *
 * 如果新点和上一个点完全重合，就直接复用原对象，
 * 这样可以减少不必要的 React state 更新和 SVG 重绘。
 */
export function appendPointToMaskStroke(
  stroke: MagicEraserMaskStroke,
  point: NormalizedMaskPoint,
): MagicEraserMaskStroke {
  const lastPoint = stroke.points[stroke.points.length - 1];
  if (lastPoint?.x === point.x && lastPoint.y === point.y) {
    return stroke;
  }

  return {
    ...stroke,
    points: [...stroke.points, point],
  };
}

/**
 * 用拖拽起止点创建一个标准化矩形。
 *
 * 用户可能从任意方向拖拽，所以这里统一归整为左上角 + 宽高。
 */
export function createMaskRectangle(
  id: string,
  start: NormalizedMaskPoint,
  end: NormalizedMaskPoint,
): MagicEraserMaskRectangle | null {
  const left = Math.min(start.x, end.x);
  const top = Math.min(start.y, end.y);
  const width = Math.abs(start.x - end.x);
  const height = Math.abs(start.y - end.y);

  if (width < _MIN_NORMALIZED_RECT_EDGE || height < _MIN_NORMALIZED_RECT_EDGE) {
    return null;
  }

  return {
    id,
    kind: "rectangle",
    x: clampNormalizedValue(left),
    y: clampNormalizedValue(top),
    width: clampNormalizedValue(width),
    height: clampNormalizedValue(height),
  };
}

/**
 * 把当前遮罩定义导出成后端可直接使用的 `mask_asset`。
 *
 * 当前项目内部约定白色区域表示“需要移除/重建的范围”，
 * 黑色区域表示“保持原图不变”，因此这里导出的是黑底白遮罩 PNG。
 */
export async function createMagicEraserMaskAsset(
  sourceAsset: ToolAssetInput,
  definition: MagicEraserMaskDefinition,
): Promise<ToolAssetInput | null> {
  if (!hasMagicEraserMask(definition)) {
    return null;
  }

  const { width, height } = await resolveAssetDimensions(sourceAsset);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("canvas_context_unavailable");
  }

  context.fillStyle = "#000000";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#ffffff";
  context.strokeStyle = "#ffffff";
  context.lineJoin = "round";
  context.lineCap = "round";

  for (const shape of definition.shapes) {
    if (shape.kind === "rectangle") {
      context.fillRect(
        shape.x * width,
        shape.y * height,
        shape.width * width,
        shape.height * height,
      );
      continue;
    }

    const lineWidth = Math.max(1, shape.normalizedWidth * Math.min(width, height));
    context.lineWidth = lineWidth;

    if (shape.points.length === 1) {
      const [point] = shape.points;
      context.beginPath();
      context.arc(point.x * width, point.y * height, lineWidth / 2, 0, Math.PI * 2);
      context.fill();
      continue;
    }

    context.beginPath();
    shape.points.forEach((point, index) => {
      const x = point.x * width;
      const y = point.y * height;
      if (index === 0) {
        context.moveTo(x, y);
        return;
      }
      context.lineTo(x, y);
    });
    context.stroke();
  }

  const dataUrl = canvas.toDataURL("image/png");
  return {
    url: dataUrl,
    mime_type: "image/png",
    filename: buildMaskFilename(sourceAsset.filename),
    width,
    height,
    size_bytes: estimateDataUrlSize(dataUrl),
  };
}

/**
 * 解析原图尺寸。
 *
 * 大多数上传文件在 `fileToAsset` 阶段已经拿到尺寸；
 * 这里保留一次图片解码兜底，是为了兼容未来从 URL 直接加载的场景。
 */
async function resolveAssetDimensions(
  sourceAsset: ToolAssetInput,
): Promise<{ width: number; height: number }> {
  if (sourceAsset.width && sourceAsset.height) {
    return { width: sourceAsset.width, height: sourceAsset.height };
  }

  const image = new window.Image();
  const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    image.onload = () => {
      if (image.naturalWidth > 0 && image.naturalHeight > 0) {
        resolve({ width: image.naturalWidth, height: image.naturalHeight });
        return;
      }
      reject(new Error("mask_dimensions_missing"));
    };
    image.onerror = () => reject(new Error("mask_dimensions_missing"));
    image.src = sourceAsset.url;
  });

  return dimensions;
}

function buildMaskFilename(sourceFilename?: string): string {
  if (!sourceFilename) {
    return "magic-eraser-mask.png";
  }

  const dotIndex = sourceFilename.lastIndexOf(".");
  if (dotIndex === -1) {
    return `${sourceFilename}-mask.png`;
  }

  return `${sourceFilename.slice(0, dotIndex)}-mask.png`;
}

function estimateDataUrlSize(dataUrl: string): number {
  const [, encoded = ""] = dataUrl.split(",", 2);
  return Math.floor((encoded.length * 3) / 4);
}

function clampNormalizedValue(value: number): number {
  return clampNumber(value, _NORMALIZED_MIN, _NORMALIZED_MAX);
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
