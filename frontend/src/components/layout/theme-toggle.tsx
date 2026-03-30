"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import {
  THEME_CHANGE_EVENT,
  ThemeMode,
  persistThemeMode,
  resolveClientThemeMode,
} from "@/lib/theme";
import type { Locale } from "@/types/marketing";

interface ThemeToggleProps {
  locale: Locale;
  compact?: boolean;
}

function subscribeTheme(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(THEME_CHANGE_EVENT, handler);

  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(THEME_CHANGE_EVENT, handler);
  };
}

function getThemeLabel(locale: Locale, mode: ThemeMode): string {
  if (locale === "zh-CN") {
    return mode === "light" ? "浅色" : "深色";
  }
  return mode === "light" ? "Light" : "Dark";
}

/**
 * 顶栏主题切换器（两档：浅色 / 深色）。
 *
 * 交互约束：
 * 1. 切换后立即生效，不依赖页面刷新。
 * 2. 切换结果同步写入 localStorage + cookie，保证刷新和新标签页一致。
 * 3. 通过全局事件通知其它组件刷新，避免各组件维护重复状态。
 */
export function ThemeToggle({ locale, compact = false }: ThemeToggleProps) {
  const mode = useSyncExternalStore(
    subscribeTheme,
    () => resolveClientThemeMode(),
    () => "dark",
  );

  const shellClass = compact
    ? "inline-flex items-center rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-1"
    : "inline-flex items-center rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-1 shadow-[var(--v0-shadow)]";

  const buildButtonClass = (targetMode: ThemeMode): string => {
    const active = targetMode === mode;
    return [
      "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition",
      active
        ? "bg-[color:var(--v0-accent)] text-[color:var(--v0-accent-dark)]"
        : "text-[color:var(--v0-text-2)] hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)]",
    ].join(" ");
  };

  return (
    <div className={shellClass} role="group" aria-label={locale === "zh-CN" ? "主题切换" : "Theme switch"}>
      <button
        type="button"
        className={buildButtonClass("light")}
        aria-pressed={mode === "light"}
        onClick={() => persistThemeMode("light")}
      >
        <Sun className="h-3.5 w-3.5" />
        <span>{getThemeLabel(locale, "light")}</span>
      </button>
      <button
        type="button"
        className={buildButtonClass("dark")}
        aria-pressed={mode === "dark"}
        onClick={() => persistThemeMode("dark")}
      >
        <Moon className="h-3.5 w-3.5" />
        <span>{getThemeLabel(locale, "dark")}</span>
      </button>
    </div>
  );
}
