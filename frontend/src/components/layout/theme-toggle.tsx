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
  tone?: "default" | "inverse";
}

const themeToggleLabelMap: Record<
  Locale,
  {
    groupLabel: string;
    light: string;
    dark: string;
  }
> = {
  en: {
    groupLabel: "Theme switch",
    light: "Light",
    dark: "Dark",
  },
  "zh-CN": {
    groupLabel: "主题切换",
    light: "浅色",
    dark: "深色",
  },
  fr: {
    groupLabel: "Sélecteur de thème",
    light: "Clair",
    dark: "Sombre",
  },
  es: {
    groupLabel: "Selector de tema",
    light: "Claro",
    dark: "Oscuro",
  },
};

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
  const label = themeToggleLabelMap[locale];
  return mode === "light" ? label.light : label.dark;
}

/**
 * 顶栏主题切换器（两档：浅色 / 深色）。
 *
 * 交互约束：
 * 1. 切换后立即生效，不依赖页面刷新。
 * 2. 切换结果同步写入 localStorage + cookie，保证刷新和新标签页一致。
 * 3. 通过全局事件通知其它组件刷新，避免各组件维护重复状态。
 */
export function ThemeToggle({ locale, compact = false, tone = "default" }: ThemeToggleProps) {
  const copy = themeToggleLabelMap[locale];
  const mode = useSyncExternalStore(
    subscribeTheme,
    () => resolveClientThemeMode(),
    () => "dark",
  );

  const shellClass = compact
    ? tone === "inverse"
      ? "inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] p-[3px]"
      : "inline-flex items-center rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-[3px]"
    : tone === "inverse"
      ? "inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] p-[3px] shadow-[0_18px_42px_-24px_rgba(0,0,0,0.62)]"
      : "inline-flex items-center rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-[3px] shadow-[var(--v0-shadow)]";

  const buildButtonClass = (targetMode: ThemeMode): string => {
    const active = targetMode === mode;
    return [
      "inline-flex h-8 w-8 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)] focus-visible:ring-offset-1 focus-visible:ring-offset-[color:var(--v0-panel)]",
      tone === "inverse"
        ? active
          ? "bg-white text-zinc-950 focus-visible:ring-white/20 focus-visible:ring-offset-[#101217]"
          : "text-zinc-400 hover:bg-white/5 hover:text-white focus-visible:ring-white/20 focus-visible:ring-offset-[#101217]"
        : active
          ? "bg-[color:var(--v0-accent)] text-[color:var(--v0-accent-dark)]"
          : "text-[color:var(--v0-text-2)] hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)]",
    ].join(" ");
  };

  return (
    <div className={shellClass} role="group" aria-label={copy.groupLabel}>
      <button
        type="button"
        className={buildButtonClass("light")}
        aria-pressed={mode === "light"}
        aria-label={getThemeLabel(locale, "light")}
        onClick={() => persistThemeMode("light")}
      >
        <Sun className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        className={buildButtonClass("dark")}
        aria-pressed={mode === "dark"}
        aria-label={getThemeLabel(locale, "dark")}
        onClick={() => persistThemeMode("dark")}
      >
        <Moon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
