"use client";

import Link from "next/link";
import { ChevronDown, Coins, Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { useOptionalAuth } from "@/hooks/use-auth";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

interface WorkspacePresetOption {
  slug: string;
  label: string;
}

interface HeaderProps {
  locale: Locale;
  modeLabel: string;
  presetLabel: string;
  presetOptions: WorkspacePresetOption[];
  onSelectPreset: (slug: string) => void;
  onCreateNewTask: () => void;
}

/**
 * 顶部导航完全按照高保真稿收口：
 * - 左侧品牌
 * - 中间模式切换
 * - 右侧新任务、额度与账户
 *
 * 这里保留一个轻量 preset 下拉，让模式驱动 UI 不会切断现有工具 slug 路由。
 */
export function Header({
  locale,
  modeLabel,
  presetLabel,
  presetOptions,
  onSelectPreset,
  onCreateNewTask,
}: HeaderProps) {
  const auth = useOptionalAuth();
  const user = auth && !auth.loading ? auth.user : null;
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const fallbackCredits = 1250;
  const fallbackUserName = "Alex Kim";

  const creditLabel = useMemo(() => {
    const credits = user?.credits ?? fallbackCredits;
    return new Intl.NumberFormat(locale).format(credits);
  }, [fallbackCredits, locale, user?.credits]);

  const userName = user?.name?.trim() || user?.email?.split("@")[0] || fallbackUserName;
  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "AK";

  return (
    <header
      data-testid="workspace-app-bar"
      className="flex h-[68px] items-center justify-between border-b border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.92)] px-[clamp(18px,1.6vw,24px)] shadow-[0_8px_24px_-20px_rgba(15,23,42,0.2)] backdrop-blur-xl"
    >
      <div className="flex min-w-0 items-center gap-[clamp(14px,1.2vw,20px)]">
        <Link href={localizePath(locale, "/")} className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl border border-[rgba(15,23,42,0.08)] bg-[#f4f5f6] text-[color:var(--v0-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
            <div className="h-5 w-5 rounded-md border-2 border-current" />
          </div>
          <span
            data-workspace-display="true"
            className="whitespace-nowrap text-[17px] font-semibold tracking-[-0.03em] text-[color:var(--v0-text)] max-[1360px]:text-[16px]"
          >
            GPT-Image Studio
          </span>
        </Link>

        <div className="h-8 w-px bg-[rgba(15,23,42,0.08)] max-[1360px]:mx-[-2px]" />

        <div className="relative">
          <button
            type="button"
            onClick={() => setPresetMenuOpen((value) => !value)}
            className="inline-flex h-11 items-center gap-3 rounded-2xl px-4 text-left transition-colors hover:bg-[rgba(15,23,42,0.04)] max-[1360px]:gap-2 max-[1360px]:px-3"
          >
            <span className="whitespace-nowrap text-[16px] font-medium text-[color:var(--v0-text)] max-[1360px]:text-[15px]">Mode: {modeLabel}</span>
            <ChevronDown className="h-4 w-4 text-[color:var(--v0-text-3)]" />
          </button>

          {presetMenuOpen ? (
            <div className="absolute left-0 top-[calc(100%+10px)] z-40 min-w-[260px] rounded-3xl border border-[rgba(15,23,42,0.08)] bg-white p-2 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.28)]">
              <div className="px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">
                {modeLabel} Presets
              </div>
              {presetOptions.map((option) => {
                const selected = option.label === presetLabel;
                return (
                  <button
                    key={option.slug}
                    type="button"
                    onClick={() => {
                      setPresetMenuOpen(false);
                      onSelectPreset(option.slug);
                    }}
                    className={[
                      "flex w-full items-center justify-between rounded-2xl px-3 py-3 text-sm transition-colors",
                      selected ? "bg-[rgba(15,23,42,0.06)] text-[color:var(--v0-text)]" : "text-[color:var(--v0-text-2)] hover:bg-[rgba(15,23,42,0.04)]",
                    ].join(" ")}
                  >
                    <span>{option.label}</span>
                    {selected ? <span className="text-xs text-[color:var(--v0-text-3)]">Current</span> : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-[clamp(10px,1vw,16px)]">
        <button
          type="button"
          onClick={onCreateNewTask}
          className="inline-flex h-11 min-w-[148px] items-center justify-center gap-2 rounded-2xl bg-[#2f3742] px-5 text-[15px] font-medium text-[#ffffff] shadow-[0_16px_32px_-20px_rgba(15,23,42,0.45)] transition-colors hover:bg-[#272e38] max-[1360px]:min-w-[132px] max-[1360px]:px-4"
          style={{ color: "#ffffff" }}
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>

        <div className="grid h-11 min-w-[102px] grid-cols-[auto_1fr] items-center gap-2 rounded-2xl border border-[rgba(15,23,42,0.08)] bg-[rgba(248,248,248,0.92)] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] max-[1360px]:min-w-[96px] max-[1360px]:px-3">
          <Coins className="h-4 w-4 text-[#b08a3f]" />
          <p className="text-[15px] font-medium leading-none text-[color:var(--v0-text)]">{creditLabel}</p>
        </div>

        <button
          type="button"
          className="inline-flex h-11 items-center gap-3 rounded-full bg-[rgba(248,248,248,0.92)] px-3 pr-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-colors hover:bg-[rgba(244,244,244,0.98)] max-[1360px]:gap-2 max-[1360px]:pr-3"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#e7e7e8] text-sm font-semibold text-[color:var(--v0-text)]">
            {userInitials}
          </span>
          <span className="whitespace-nowrap text-[14px] font-medium text-[color:var(--v0-text)] max-[1360px]:max-w-[78px] max-[1360px]:truncate">
            {userName}
          </span>
          <ChevronDown className="h-4 w-4 text-[color:var(--v0-text-3)]" />
        </button>
      </div>
    </header>
  );
}
