import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  applyThemeModeToDocument,
  normalizeThemeMode,
  persistThemeMode,
  readThemeModeFromCookieString,
  resolveClientThemeMode,
  THEME_STORAGE_KEY,
} from "@/lib/theme";

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches,
      media: "(prefers-color-scheme: light)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function clearThemeCookie() {
  document.cookie = "AITOOL_THEME=; Max-Age=0; Path=/";
}

describe("theme helpers", () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearThemeCookie();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.style.colorScheme = "";
    mockMatchMedia(false);
  });

  it("normalizes only light or dark values", () => {
    expect(normalizeThemeMode("light")).toBe("light");
    expect(normalizeThemeMode("dark")).toBe("dark");
    expect(normalizeThemeMode("system")).toBeNull();
    expect(normalizeThemeMode(null)).toBeNull();
  });

  it("extracts theme from cookie string", () => {
    expect(readThemeModeFromCookieString("foo=bar; AITOOL_THEME=light")).toBe("light");
    expect(readThemeModeFromCookieString("AITOOL_THEME=dark; foo=bar")).toBe("dark");
    expect(readThemeModeFromCookieString("AITOOL_THEME=invalid")).toBeNull();
  });

  it("resolves theme with priority localStorage > cookie > system", () => {
    mockMatchMedia(true);
    expect(resolveClientThemeMode()).toBe("light");

    document.cookie = "AITOOL_THEME=dark; Path=/";
    expect(resolveClientThemeMode()).toBe("dark");

    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(resolveClientThemeMode()).toBe("light");
  });

  it("persists theme to localStorage/cookie and applies to html", () => {
    persistThemeMode("light");

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.cookie).toContain("AITOOL_THEME=light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("applies theme to document root", () => {
    applyThemeModeToDocument("dark");

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });
});
