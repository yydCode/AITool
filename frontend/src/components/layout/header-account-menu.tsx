"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid, LogOut, ChevronDown, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useOptionalAuth } from "@/hooks/use-auth";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

interface HeaderAccountMenuProps {
  locale: Locale;
  workspaceLabel: string;
  logoutLabel: string;
  creditsLabel: string;
}

/**
 * 登录态导航采用主流 SaaS 的“账户入口 + 下拉菜单”结构。
 *
 * 设计意图：
 * 1. 顶栏主轴尽量只保留“语言 + 账户入口”，避免登录后右侧过于拥挤。
 * 2. 额度信息归并到账户信息卡片，用户在同一处就能看到身份与额度。
 * 3. 菜单中只保留核心动作（进入工作台、退出登录），降低视觉噪音。
 */
export function HeaderAccountMenu({ locale, workspaceLabel, logoutLabel, creditsLabel }: HeaderAccountMenuProps) {
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const userDisplayName = useMemo(() => {
    if (!resolvedUser) {
      return "";
    }

    const trimmedName = resolvedUser.name.trim();
    if (trimmedName.length > 0) {
      return trimmedName;
    }

    return resolvedUser.email.split("@")[0] ?? resolvedUser.email;
  }, [resolvedUser]);

  const userInitial = useMemo(() => {
    const firstChar = userDisplayName.trim().charAt(0);
    return firstChar ? firstChar.toUpperCase() : "A";
  }, [userDisplayName]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (!resolvedUser) {
    return null;
  }

  return (
    <div className="relative hidden items-center md:flex" ref={containerRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((value) => !value)}
        className="inline-flex items-center gap-3 rounded-full border border-zinc-700/80 bg-zinc-900/78 px-2.5 py-2 text-left text-zinc-300 shadow-[0_18px_44px_-30px_rgba(0,0,0,0.58)] transition hover:border-zinc-600 hover:text-white"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-zinc-100 to-zinc-300 text-sm font-semibold text-zinc-950">
          {userInitial}
        </span>
        <span className="hidden min-w-0 xl:block">
          <span className="block max-w-[148px] truncate text-sm font-semibold text-white">{userDisplayName}</span>
          <span className="block max-w-[148px] truncate text-xs text-zinc-500">{resolvedUser.email}</span>
        </span>
        <ChevronDown className={["h-4 w-4 shrink-0 transition", menuOpen ? "rotate-180" : ""].join(" ")} />
      </button>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-[calc(100%+12px)] z-50 w-[280px] rounded-[24px] border border-zinc-700/90 bg-zinc-950/96 p-2.5 shadow-[0_24px_70px_-28px_rgba(0,0,0,0.72)] backdrop-blur-xl"
            role="menu"
            aria-label={userDisplayName}
          >
            <div className="rounded-[20px] border border-zinc-800 bg-zinc-900/70 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Account</p>
              <p className="mt-2 truncate text-sm font-semibold text-white">{userDisplayName}</p>
              <p className="mt-1 truncate text-sm text-zinc-400">{resolvedUser.email}</p>
              <div className="mt-3 flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2">
                <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-zinc-500">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                  {creditsLabel}
                </span>
                <span className="text-sm font-semibold text-white">{resolvedUser.credits}</span>
              </div>
            </div>

            <div className="mt-2 grid gap-1">
              <Link
                href={localizePath(locale, "/tools")}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between rounded-[18px] px-3.5 py-3 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-white"
                role="menuitem"
              >
                <span className="inline-flex items-center gap-3">
                  <LayoutGrid className="h-4 w-4 text-zinc-500" />
                  <span>{workspaceLabel}</span>
                </span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  auth?.logout();
                }}
                className="flex items-center gap-3 rounded-[18px] px-3.5 py-3 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-white"
                role="menuitem"
              >
                <LogOut className="h-4 w-4 text-zinc-500" />
                <span>{logoutLabel}</span>
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
