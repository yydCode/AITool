import { describe, expect, it } from "vitest";

import { getLocaleFromPathname, localizePath, stripLocalePrefix, swapLocalePath } from "@/lib/i18n";

describe("locale path helpers", () => {
  it("detects chinese mirror routes", () => {
    expect(getLocaleFromPathname("/zh-cn/tools")).toBe("zh-CN");
    expect(getLocaleFromPathname("/tools")).toBe("en");
  });

  it("strips the locale prefix cleanly", () => {
    expect(stripLocalePrefix("/zh-cn/tools/background-remover")).toBe("/tools/background-remover");
    expect(stripLocalePrefix("/")).toBe("/");
  });

  it("localizes routes without duplicating prefixes", () => {
    expect(localizePath("zh-CN", "/tools")).toBe("/zh-cn/tools");
    expect(localizePath("en", "/zh-cn/tools")).toBe("/tools");
  });

  it("swaps locales while keeping the current route", () => {
    expect(swapLocalePath("/zh-cn/tools/background-remover", "en")).toBe("/tools/background-remover");
    expect(swapLocalePath("/tools/background-remover", "zh-CN")).toBe("/zh-cn/tools/background-remover");
  });
});
