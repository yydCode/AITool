import { describe, expect, it } from "vitest";

import { isSupportedToolSlug, resolveLocalizedString, resolveLocalizedStringArray, resolveLocalizedValue, sanitizeToolSlugList } from "@/lib/cms";

describe("cms mapper", () => {
  it("falls back to English when locale value is missing", () => {
    const value = {
      en: "Home title",
      "zh-CN": "首页标题",
    };

    expect(resolveLocalizedString(value, "fr")).toBe("Home title");
    expect(resolveLocalizedString(value, "zh-CN")).toBe("首页标题");
  });

  it("returns null for missing or blank localized strings", () => {
    expect(resolveLocalizedString(undefined, "en")).toBeNull();
    expect(resolveLocalizedString({ en: "   " }, "en")).toBeNull();
  });

  it("supports non-localized object values", () => {
    const directObject = { label: "Open workspace", href: "/workspace" };
    expect(resolveLocalizedValue<{ label: string; href: string }>(directObject, "fr")).toEqual(directObject);
  });

  it("resolves localized keyword arrays with English fallback", () => {
    const keywords = {
      en: ["image ai", "background remover"],
      fr: ["outil image ia"],
    };

    expect(resolveLocalizedStringArray(keywords, "fr")).toEqual(["outil image ia"]);
    expect(resolveLocalizedStringArray(keywords, "es")).toEqual(["image ai", "background remover"]);
  });

  it("validates tool slug against public image tools", () => {
    expect(isSupportedToolSlug("background-remover")).toBe(true);
    expect(isSupportedToolSlug("text-generator")).toBe(false);
  });

  it("filters hidden tool slugs to the public image-tool enum and removes duplicates", () => {
    const raw = ["background-remover", "text-generator", "background-remover", 123, "  magic-eraser  "];
    expect(sanitizeToolSlugList(raw)).toEqual(["background-remover", "magic-eraser"]);
  });
});
