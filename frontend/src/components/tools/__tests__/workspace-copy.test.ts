import { describe, expect, it } from "vitest";

import { workspaceCopyCatalog } from "@/components/tools/workspace-copy";
import { locales } from "@/config/marketing";

function describeShape(value: unknown): unknown {
  if (Array.isArray(value)) {
    return {
      type: "array",
      item: value.length > 0 ? describeShape(value[0]) : "empty-array",
    };
  }

  if (typeof value === "function") {
    return `function:${value.length}`;
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nestedValue]) => [key, describeShape(nestedValue)]),
    );
  }

  return typeof value;
}

describe("workspace copy", () => {
  it("keeps workspace copy shapes aligned across enabled locales", () => {
    const [baselineLocale, ...otherLocales] = locales;
    const baselineShape = describeShape(workspaceCopyCatalog[baselineLocale]);

    for (const locale of otherLocales) {
      expect(describeShape(workspaceCopyCatalog[locale])).toEqual(baselineShape);
    }
  });
});
