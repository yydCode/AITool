"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { getV0SiteCopy, getV0ToolCopy, type V0ToolSlug } from "@/config/v0-content";
import { useOptionalAuth } from "@/hooks/use-auth";
import { localizePath, stripLocalePrefix } from "@/lib/i18n";
import { PUBLIC_IMAGE_TOOL_SLUGS } from "@/lib/public-tools";
import type { Locale } from "@/types/marketing";

import { HeaderAccountMenu } from "./header-account-menu";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";

const localeFallbackCopy: Record<Locale, { imageToolEyebrow: string; imageToolsLabel: string }> = {
  en: {
    imageToolEyebrow: "Image tool",
    imageToolsLabel: "Image Tools",
  },
  "zh-CN": {
    imageToolEyebrow: "图片工具",
    imageToolsLabel: "图片工具",
  },
};

function subscribeToHydration() {
  return () => undefined;
}

function BrandMark() {
  return (
    <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 text-sm font-bold text-white shadow-[0_18px_36px_-18px_rgba(82,185,255,0.76)]">
      A
    </span>
  );
}

function isLinkActive(currentBasePath: string, href: string): boolean {
  const normalizedHref = stripLocalePrefix(href.split("#")[0] || "/");

  if (href.includes("#")) {
    return currentBasePath === "/";
  }

  if (normalizedHref === "/tools") {
    return currentBasePath === "/tools" || currentBasePath.startsWith("/tools/");
  }

  return currentBasePath === normalizedHref;
}

function DesktopGuestActions({ locale }: { locale: Locale }) {
  const copy = getV0SiteCopy(locale).navigation;
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;
  const primaryCtaLabel = copy.primaryCta.label.trim() || (locale === "zh-CN" ? "免费开始" : "Start free");

  if (resolvedUser) {
    return null;
  }

  return (
    <div className="hidden items-center gap-2 lg:flex">
      <Link
        href={localizePath(locale, "/login")}
        className="inline-flex h-10 items-center rounded-full border border-zinc-700/80 bg-zinc-900/65 px-4 text-sm font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-zinc-900 hover:text-white"
      >
        {copy.loginLabel}
      </Link>
      <Link
        href={localizePath(locale, copy.primaryCta.href)}
        className="inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-semibold text-zinc-950 shadow-[0_16px_40px_-28px_rgba(255,255,255,0.65)] transition hover:bg-zinc-100"
        style={{ color: "rgb(9 9 11)" }}
      >
        {primaryCtaLabel}
      </Link>
    </div>
  );
}

function MobileActions({ locale, onNavigate }: { locale: Locale; onNavigate: () => void }) {
  const copy = getV0SiteCopy(locale).navigation;
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;

  if (resolvedUser) {
    return (
      <div className="grid gap-2 pt-2">
        <Link href={localizePath(locale, "/tools")} onClick={onNavigate} className="v0-btn v0-btn-secondary justify-center">
          {copy.workspaceLabel}
        </Link>
        <button
          type="button"
          className="v0-btn v0-btn-ghost justify-center"
          onClick={() => {
            onNavigate();
            auth?.logout();
          }}
        >
          {copy.logoutLabel}
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-2 pt-2">
      <Link href={localizePath(locale, "/login")} onClick={onNavigate} className="v0-btn v0-btn-ghost justify-center">
        {copy.loginLabel}
      </Link>
      <Link href={localizePath(locale, copy.primaryCta.href)} onClick={onNavigate} className="v0-btn v0-btn-primary justify-center">
        {copy.primaryCta.label}
      </Link>
    </div>
  );
}

function SharedHeader({ locale }: { locale: Locale }) {
  const copy = getV0SiteCopy(locale).navigation;
  const pathname = usePathname() || "/";
  const currentBasePath = stripLocalePrefix(pathname);
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopToolsOpen, setDesktopToolsOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const desktopToolsRef = useRef<HTMLDivElement | null>(null);

  const links = useMemo(() => copy.links.map((link) => ({ ...link, href: localizePath(locale, link.href) })), [copy.links, locale]);
  const toolMenuItems = useMemo(
    () =>
      PUBLIC_IMAGE_TOOL_SLUGS.map((slug) => {
        const tool = getV0ToolCopy(locale, slug as V0ToolSlug);
        return {
          slug,
          href: localizePath(locale, `/tools/${slug}`),
          title: tool?.title ?? slug,
          eyebrow: tool?.eyebrow ?? localeFallbackCopy[locale].imageToolEyebrow,
        };
      }),
    [locale],
  );
  const imageToolsLink = copy.links.find((item) => item.href === "/#image-tools");
  const imageToolsLabel = imageToolsLink?.label ?? localeFallbackCopy[locale].imageToolsLabel;
  const localizedImageToolsHref = localizePath(locale, "/#image-tools");
  const toolsTriggerActive = currentBasePath === "/" || currentBasePath === "/tools" || currentBasePath.startsWith("/tools/");

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!desktopToolsRef.current?.contains(event.target as Node)) {
        setDesktopToolsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDesktopToolsOpen(false);
      }
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <motion.header
      initial={false}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 px-4 pt-4 md:px-8"
    >
      <div className="mx-auto w-full max-w-6xl">
        <nav
          aria-label={copy.ariaLabel}
          className="relative flex items-center justify-between rounded-full border border-[color:var(--v0-nav-border)] bg-[var(--v0-nav-bg)] px-5 py-3.5 shadow-[var(--v0-shadow)] backdrop-blur-xl lg:px-6"
        >
          <Link href={localizePath(locale, "/")} className="flex items-center gap-3">
            <BrandMark />
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-white">{copy.brandName}</p>
              <p className="mt-1 text-xs text-zinc-500">{copy.brandTagline}</p>
            </div>
          </Link>

          <div className="hidden items-center gap-1.5 md:flex">
            <div
              ref={desktopToolsRef}
              className="relative"
              onMouseEnter={() => setDesktopToolsOpen(true)}
              onMouseLeave={() => setDesktopToolsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setDesktopToolsOpen((value) => !value)}
                className="relative inline-flex h-10 items-center gap-1 rounded-full px-4 text-sm text-zinc-300 transition-colors hover:text-white"
                aria-expanded={desktopToolsOpen}
                aria-haspopup="menu"
              >
                {hydrated && toolsTriggerActive ? (
                  <motion.span
                    layoutId="v0-navbar-active"
                    className="absolute inset-0 rounded-full border border-zinc-700/70 bg-zinc-800/80"
                    transition={{ type: "spring", stiffness: 500, damping: 32 }}
                  />
                ) : null}
                <span className="relative z-10">{imageToolsLabel}</span>
                <ChevronDown className={["relative z-10 h-4 w-4 transition", desktopToolsOpen ? "rotate-180" : ""].join(" ")} />
              </button>

              <AnimatePresence>
                {desktopToolsOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute left-0 top-[calc(100%+10px)] z-50 w-[280px] rounded-2xl border border-zinc-700 bg-zinc-950/96 p-2 shadow-[0_24px_70px_-32px_rgba(0,0,0,0.7)] backdrop-blur-xl"
                    role="menu"
                    aria-label={imageToolsLabel}
                  >
                    {toolMenuItems.map((item) => (
                      <Link
                        key={item.slug}
                        href={item.href}
                        onClick={() => setDesktopToolsOpen(false)}
                        className="block rounded-xl px-3 py-2.5 transition hover:bg-zinc-900"
                        role="menuitem"
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">{item.eyebrow}</p>
                        <p className="mt-1 text-sm font-semibold text-zinc-200">{item.title}</p>
                      </Link>
                    ))}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {links.map((item, index) => {
              if (copy.links[index]?.href === "/#image-tools") {
                return null;
              }
              const active = hydrated && isLinkActive(currentBasePath, copy.links[index]?.href ?? item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="relative inline-flex h-10 items-center rounded-full px-4 text-sm text-zinc-300 transition-colors hover:text-white"
                >
                  {active ? (
                    <motion.span
                      layoutId="v0-navbar-active"
                      className="absolute inset-0 rounded-full border border-zinc-700/70 bg-zinc-800/80"
                      transition={{ type: "spring", stiffness: 500, damping: 32 }}
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle locale={locale} compact />
            <LocaleSwitcher locale={locale} label={copy.languageLabel} compact />
            {resolvedUser ? (
              <HeaderAccountMenu
                locale={locale}
                workspaceLabel={copy.workspaceLabel}
                logoutLabel={copy.logoutLabel}
                creditsLabel={copy.creditsLabel}
              />
            ) : null}
            <DesktopGuestActions locale={locale} />
          </div>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-zinc-800 bg-zinc-900/80 text-zinc-300 md:hidden"
            aria-expanded={mobileMenuOpen}
            aria-label={copy.ariaLabel}
            onClick={() => setMobileMenuOpen((value) => !value)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>

        {mobileMenuOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-3 rounded-[28px] border border-zinc-800 bg-zinc-900/90 p-4 shadow-[0_24px_80px_-40px_rgba(0,0,0,0.72)] backdrop-blur-md md:hidden"
          >
            <div className="grid gap-2">
              <ThemeToggle locale={locale} compact />
              <LocaleSwitcher locale={locale} label={copy.languageLabel} compact onNavigate={() => setMobileMenuOpen(false)} />

              <button
                type="button"
                onClick={() => setMobileToolsOpen((value) => !value)}
                className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                aria-expanded={mobileToolsOpen}
              >
                <span>{imageToolsLabel}</span>
                <ChevronDown className={["h-4 w-4 transition", mobileToolsOpen ? "rotate-180" : ""].join(" ")} />
              </button>

              <AnimatePresence initial={false}>
                {mobileToolsOpen ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50"
                  >
                    <div className="grid gap-1 p-2">
                      {toolMenuItems.map((item) => (
                        <Link
                          key={item.slug}
                          href={item.href}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            setMobileToolsOpen(false);
                          }}
                          className="rounded-xl px-3 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-900 hover:text-white"
                        >
                          <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-500">{item.eyebrow}</p>
                          <p className="mt-1 font-medium">{item.title}</p>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {links.map((item) => (
                item.href === localizedImageToolsHref ? null : (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-2xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                  >
                    {item.label}
                  </Link>
                )
              ))}
            </div>
            <MobileActions locale={locale} onNavigate={() => setMobileMenuOpen(false)} />
          </motion.div>
        ) : null}
      </div>
    </motion.header>
  );
}

export function LandingHeader({ locale }: { locale: Locale }) {
  return <SharedHeader locale={locale} />;
}

export function WorkbenchHeader({ locale }: { locale: Locale }) {
  return <SharedHeader locale={locale} />;
}

export function SiteHeader({ locale }: { locale: Locale }) {
  return <SharedHeader locale={locale} />;
}
