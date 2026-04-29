"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { enabledLocales, getLocaleDefinition } from "@/i18n/locales";
import { swapLocalePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

interface LocaleSwitcherProps {
  locale: Locale;
  label: string;
  compact?: boolean;
  tone?: "dark" | "light" | "inverse" | "studio";
  onNavigate?: () => void;
}

export function LocaleSwitcher({ locale, label, compact = false, tone = "dark", onNavigate }: LocaleSwitcherProps) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const allLocales = enabledLocales;
  const shellClass =
    tone === "inverse"
      ? "border-white/10 bg-white/[0.04] text-zinc-300"
      : tone === "studio"
        ? "border-[rgba(96,118,154,0.12)] bg-[rgba(255,255,255,0.56)] text-[color:var(--v0-text-2)] shadow-[0_16px_32px_-28px_rgba(48,72,112,0.14)]"
      : tone === "dark"
      ? "border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] text-[color:var(--v0-text-2)]"
      : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] text-[color:var(--v0-text-2)]";
  const triggerClass =
    tone === "inverse"
      ? "inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-zinc-950 transition hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20 focus-visible:ring-offset-1 focus-visible:ring-offset-[#101217]"
      : tone === "studio"
        ? "inline-flex h-9 items-center gap-1.5 rounded-full bg-white/80 px-3.5 text-[color:var(--v0-text)] transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)] focus-visible:ring-offset-1 focus-visible:ring-offset-white"
      : "inline-flex h-8 items-center gap-1.5 rounded-full bg-[color:var(--v0-accent)] px-3 text-[color:var(--v0-accent-dark)] transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)] focus-visible:ring-offset-1 focus-visible:ring-offset-[color:var(--v0-panel)]";
  const menuClass =
    tone === "inverse"
      ? "absolute right-0 top-[calc(100%+6px)] z-50 min-w-[148px] rounded-2xl border border-white/10 bg-[#111317] p-1.5 shadow-[0_18px_42px_-24px_rgba(0,0,0,0.62)]"
      : tone === "studio"
        ? "absolute right-0 top-[calc(100%+8px)] z-50 min-w-[152px] rounded-2xl border border-[rgba(96,118,154,0.12)] bg-[rgba(250,252,255,0.98)] p-1.5 shadow-[0_24px_44px_-30px_rgba(48,72,112,0.18)] backdrop-blur-xl"
      : "absolute right-0 top-[calc(100%+6px)] z-50 min-w-[148px] rounded-2xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-strong)] p-1.5 shadow-[var(--v0-shadow)] backdrop-blur-xl";
  const activeItemClass =
    tone === "inverse"
      ? "bg-white/8 text-white"
      : tone === "studio"
        ? "bg-white text-[color:var(--v0-text)] shadow-[0_8px_16px_-14px_rgba(48,72,112,0.14)]"
      : "bg-[color:var(--v0-panel-muted)] text-[color:var(--v0-text)]";
  const linkItemClass =
    tone === "inverse"
      ? "text-zinc-300 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20"
      : tone === "studio"
        ? "text-[color:var(--v0-text-2)] hover:bg-[rgba(255,255,255,0.72)] hover:text-[color:var(--v0-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
      : "text-[color:var(--v0-text-2)] hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]";
  const currentLocaleLabel = getLocaleDefinition(locale)?.label ?? locale;

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={[
        "relative inline-flex items-center rounded-full border p-[3px] text-[11px] font-semibold backdrop-blur-xl",
        shellClass,
        compact ? "" : "shadow-[0_14px_40px_-28px_rgba(0,0,0,0.52)]",
      ].join(" ")}
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={triggerClass}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={label}
      >
        <span>{currentLocaleLabel}</span>
        <ChevronDown className={["h-3 w-3 transition", open ? "rotate-180" : ""].join(" ")} />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={menuClass}
            role="menu"
            aria-label={label}
          >
            {allLocales.map((targetLocale) => {
              const active = targetLocale === locale;
              const itemClass = "flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition";
              const targetLabel = getLocaleDefinition(targetLocale)?.label ?? targetLocale;

              if (active) {
                return (
                  <div
                    key={targetLocale}
                    className={`${itemClass} ${activeItemClass}`}
                    aria-current="true"
                  >
                    <span>{targetLabel}</span>
                    <Check className="h-4 w-4 text-emerald-400" />
                  </div>
                );
              }

              return (
                <Link
                  key={targetLocale}
                  href={swapLocalePath(pathname, targetLocale)}
                  onClick={() => {
                    setOpen(false);
                    onNavigate?.();
                  }}
                  prefetch={false}
                  className={`${itemClass} ${linkItemClass}`}
                  role="menuitem"
                >
                  <span>{targetLabel}</span>
                </Link>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
