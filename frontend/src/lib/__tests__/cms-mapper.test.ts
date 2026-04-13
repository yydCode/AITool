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

  it("unwraps serialized localized string payloads", () => {
    const value = JSON.stringify({
      en: "Create a sharper image workflow",
      "zh-CN": "创建更清晰的图片工作流",
    });

    expect(resolveLocalizedString(value, "en")).toBe("Create a sharper image workflow");
    expect(resolveLocalizedString(value, "zh-CN")).toBe("创建更清晰的图片工作流");
  });

  it("unwraps double-serialized localized string payloads", () => {
    const nested = JSON.stringify({
      en: JSON.stringify({
        en: "AI IMAGE WORKFLOW",
        "zh-CN": "AI 图片工作流",
      }),
    });

    expect(resolveLocalizedString(nested, "en")).toBe("AI IMAGE WORKFLOW");
    expect(resolveLocalizedString(nested, "zh-CN")).toBe("AI 图片工作流");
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
