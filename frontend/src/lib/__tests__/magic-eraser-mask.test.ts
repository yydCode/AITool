import { describe, expect, it } from "vitest";

import {
  appendPointToMaskStroke,
  createEmptyMagicEraserMask,
  createMaskRectangle,
  createMaskStroke,
  hasMagicEraserMask,
  toNormalizedBrushWidth,
} from "@/lib/magic-eraser-mask";

describe("magic-eraser-mask helpers", () => {
  it("normalizes reverse drag into a stable rectangle", () => {
    const rectangle = createMaskRectangle(
      "rect-1",
      { x: 0.82, y: 0.74 },
      { x: 0.18, y: 0.22 },
    );

    expect(rectangle).toEqual({
      id: "rect-1",
      kind: "rectangle",
      x: 0.18,
      y: 0.22,
      width: 0.6399999999999999,
      height: 0.52,
    });
  });

  it("reports whether a mask already contains selection content", () => {
    const empty = createEmptyMagicEraserMask();
    const stroke = createMaskStroke("stroke-1", { x: 0.4, y: 0.5 }, 0.05);

    expect(hasMagicEraserMask(empty)).toBe(false);
    expect(hasMagicEraserMask({ shapes: [stroke] })).toBe(true);
  });

  it("appends new brush points without duplicating the same coordinate", () => {
    const stroke = createMaskStroke("stroke-1", { x: 0.4, y: 0.5 }, 0.05);
    const withDuplicate = appendPointToMaskStroke(stroke, { x: 0.4, y: 0.5 });
    const withNewPoint = appendPointToMaskStroke(stroke, { x: 0.48, y: 0.55 });

    expect(withDuplicate).toBe(stroke);
    expect(withNewPoint.points).toEqual([
      { x: 0.4, y: 0.5 },
      { x: 0.48, y: 0.55 },
    ]);
  });

  it("converts brush size into normalized width by stage short edge", () => {
    expect(toNormalizedBrushWidth(48, 800, 400)).toBeCloseTo(0.12, 6);
  });
});

