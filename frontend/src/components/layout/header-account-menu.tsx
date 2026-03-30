"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid, LogOut, Sparkles } from "lucide-react";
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
        className="inline-flex items-center gap-2.5 rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-2 py-1.5 text-left text-[color:var(--v0-text-2)] shadow-[var(--v0-shadow)] transition hover:border-[color:var(--v0-border-strong)] hover:text-[color:var(--v0-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)] focus-visible:ring-offset-1 focus-visible:ring-offset-[color:var(--v0-panel)]"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-zinc-100 to-zinc-300 text-xs font-semibold text-zinc-950">
          {userInitial}
        </span>
        <span className="min-w-0">
          <span className="block max-w-[152px] truncate text-sm font-semibold text-[color:var(--v0-text)]">{userDisplayName}</span>
        </span>
      </button>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-[calc(100%+12px)] z-50 w-[280px] rounded-[24px] border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-strong)] p-2.5 shadow-[var(--v0-shadow)] backdrop-blur-xl"
            role="menu"
            aria-label={userDisplayName}
          >
            <div className="rounded-[20px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">Account</p>
              <p className="mt-2 truncate text-sm font-semibold text-[color:var(--v0-text)]">{userDisplayName}</p>
              <p className="mt-1 truncate text-sm text-[color:var(--v0-text-2)]">{resolvedUser.email}</p>
              <div className="mt-3 flex items-center justify-between rounded-xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-2">
                <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                  {creditsLabel}
                </span>
                <span className="text-sm font-semibold text-[color:var(--v0-text)]">{resolvedUser.credits}</span>
              </div>
            </div>

            <div className="mt-2 grid gap-1">
              <Link
                href={localizePath(locale, "/tools")}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between rounded-[18px] px-3.5 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
                role="menuitem"
              >
                <span className="inline-flex items-center gap-3">
                  <LayoutGrid className="h-4 w-4 text-[color:var(--v0-text-3)]" />
                  <span>{workspaceLabel}</span>
                </span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  auth?.logout();
                }}
                className="flex items-center gap-3 rounded-[18px] px-3.5 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
                role="menuitem"
              >
                <LogOut className="h-4 w-4 text-[color:var(--v0-text-3)]" />
                <span>{logoutLabel}</span>
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
