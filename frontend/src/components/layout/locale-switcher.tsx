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
  tone?: "dark" | "light";
  onNavigate?: () => void;
}

export function LocaleSwitcher({ locale, label, compact = false, tone = "dark", onNavigate }: LocaleSwitcherProps) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const allLocales = enabledLocales;
  const shellClass = tone === "dark" ? "border-zinc-700 bg-zinc-900/80 text-zinc-300" : "border-zinc-700 bg-zinc-900/80 text-zinc-300";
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
        "relative inline-flex items-center rounded-full border p-1 text-xs font-semibold backdrop-blur-xl",
        shellClass,
        compact ? "" : "shadow-[0_14px_40px_-28px_rgba(0,0,0,0.52)]",
      ].join(" ")}
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-zinc-950 transition hover:bg-zinc-100"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={label}
      >
        <span>{currentLocaleLabel}</span>
        <ChevronDown className={["h-3.5 w-3.5 transition", open ? "rotate-180" : ""].join(" ")} />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-[152px] rounded-2xl border border-zinc-700 bg-zinc-950/96 p-1.5 shadow-[0_20px_50px_-26px_rgba(0,0,0,0.7)] backdrop-blur-xl"
            role="menu"
            aria-label={label}
          >
            {allLocales.map((targetLocale) => {
              const active = targetLocale === locale;
              const itemClass = "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition";
              const targetLabel = getLocaleDefinition(targetLocale)?.label ?? targetLocale;

              if (active) {
                return (
                  <div key={targetLocale} className={`${itemClass} bg-zinc-900 text-white`} aria-current="true">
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
                  className={`${itemClass} text-zinc-300 hover:bg-zinc-900 hover:text-white`}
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
