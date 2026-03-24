/**
 * Magic Eraser 遮罩编辑器使用的归一化坐标与图形类型。
 *
 * 这里把所有坐标都约束在 0-1 的归一化空间内，
 * 目的是让遮罩编辑区域在不同屏幕尺寸和响应式布局下都能稳定复用，
 * 不会因为预览容器缩放而让选区漂移。
 */

export interface NormalizedMaskPoint {
  x: number;
  y: number;
}

/**
 * 涂抹模式生成的笔画。
 *
 * `normalizedWidth` 不是固定像素，而是相对于预览短边的比例。
 * 这样导出遮罩时可以按原图尺寸恢复出接近一致的笔刷粗细。
 */
export interface MagicEraserMaskStroke {
  id: string;
  kind: "stroke";
  points: NormalizedMaskPoint[];
  normalizedWidth: number;
}

/**
 * 框选模式生成的矩形遮罩。
 *
 * 为了让撤销、重绘和导出逻辑更简单，这里保存为归一化的左上角 + 宽高。
 */
export interface MagicEraserMaskRectangle {
  id: string;
  kind: "rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
}

export type MagicEraserMaskShape = MagicEraserMaskStroke | MagicEraserMaskRectangle;

/**
 * 统一的遮罩定义。
 *
 * `shapes` 按用户操作顺序保存，这样“撤销一步”只需要移除最后一项，
 * 不需要额外维护复杂的历史栈。
 */
export interface MagicEraserMaskDefinition {
  shapes: MagicEraserMaskShape[];
}

