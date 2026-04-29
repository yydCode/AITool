"use client";

import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";

import { getV0SiteCopy, getV0ToolCopy, type V0ToolSlug } from "@/config/v0-content";
import { useOptionalAuth } from "@/hooks/use-auth";
import { localizePath } from "@/lib/i18n";
import { PUBLIC_IMAGE_TOOL_SLUGS } from "@/lib/public-tools";
import type { Locale } from "@/types/marketing";

import { HeaderAccountMenu } from "./header-account-menu";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";

const localeFallbackCopy: Record<
  Locale,
  {
    imageToolEyebrow: string;
    toolsLabel: string;
    resourcesLabel: string;
    faqLabel: string;
    blogsLabel: string;
    registerLabel: string;
    accountLabel: string;
  }
> = {
  en: {
    imageToolEyebrow: "Image tool",
    toolsLabel: "Tools",
    resourcesLabel: "Resources",
    faqLabel: "FAQ",
    blogsLabel: "Blogs",
    registerLabel: "Register",
    accountLabel: "Account",
  },
  "zh-CN": {
    imageToolEyebrow: "图片工具",
    toolsLabel: "工具",
    resourcesLabel: "资源",
    faqLabel: "FAQ",
    blogsLabel: "Blogs",
    registerLabel: "注册",
    accountLabel: "账户中心",
  },
  fr: {
    imageToolEyebrow: "Outil image",
    toolsLabel: "Outils",
    resourcesLabel: "Ressources",
    faqLabel: "FAQ",
    blogsLabel: "Blogs",
    registerLabel: "Créer un compte",
    accountLabel: "Compte",
  },
  es: {
    imageToolEyebrow: "Herramienta de imagen",
    toolsLabel: "Herramientas",
    resourcesLabel: "Recursos",
    faqLabel: "FAQ",
    blogsLabel: "Blogs",
    registerLabel: "Registrarse",
    accountLabel: "Cuenta",
  },
};

function BrandMark() {
  return (
    <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-[#16181d] text-sm font-semibold text-white">
      A
    </span>
  );
}

function DesktopGuestActions({ locale }: { locale: Locale }) {
  const copy = getV0SiteCopy(locale).navigation;
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;
  const registerLabel = localeFallbackCopy[locale].registerLabel;
  const accountBtnBaseClass =
    "inline-flex h-10 min-w-[84px] items-center justify-center rounded-xl border border-white/10 px-3.5 text-sm font-medium transition";

  if (resolvedUser) {
    return null;
  }

  return (
    <div className="hidden items-center gap-2 lg:flex">
      <Link
        href={localizePath(locale, "/login")}
        className={`${accountBtnBaseClass} bg-transparent text-zinc-300 hover:bg-white/5 hover:text-white`}
      >
        {copy.loginLabel}
      </Link>
      <Link
        href={localizePath(locale, "/register")}
        /**
         * 游客态右侧第二按钮固定为“注册”，与“登录”形成标准账户入口组合。
         * 按钮文字直接绑定主题变量 `--v0-accent-dark`，避免被浅色主题的 `.text-white` 全局覆盖规则误伤。
         * 这样在浅色主题是白字、深色主题是深字，和主色背景保持稳定对比度。
         */
        className={`${accountBtnBaseClass} border-transparent bg-white text-zinc-950 hover:bg-zinc-100`}
      >
        {registerLabel}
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
        <Link href={localizePath(locale, "/account")} onClick={onNavigate} className="v0-btn v0-btn-ghost justify-center">
          {localeFallbackCopy[locale].accountLabel}
        </Link>
        <Link href={localizePath(locale, "/workspace")} onClick={onNavigate} className="v0-btn v0-btn-secondary justify-center">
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
      <Link href={localizePath(locale, "/register")} onClick={onNavigate} className="v0-btn v0-btn-primary justify-center">
        {localeFallbackCopy[locale].registerLabel}
      </Link>
    </div>
  );
}

function SharedHeader({ locale }: { locale: Locale }) {
  const copy = getV0SiteCopy(locale).navigation;
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopToolsOpen, setDesktopToolsOpen] = useState(false);
  const [desktopResourcesOpen, setDesktopResourcesOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileResourcesOpen, setMobileResourcesOpen] = useState(false);
  const desktopToolsRef = useRef<HTMLDivElement | null>(null);
  const desktopResourcesRef = useRef<HTMLDivElement | null>(null);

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
  const resourcesMenuItems = useMemo(
    () =>
      (copy.resourcesMenu.links.length > 0
        ? copy.resourcesMenu.links
        : [
            { label: localeFallbackCopy[locale].faqLabel, href: "/faq" },
            { label: localeFallbackCopy[locale].blogsLabel, href: "/blogs" },
          ]).map((link) => ({
        ...link,
        href: localizePath(locale, link.href),
      })),
    [copy.resourcesMenu.links, locale],
  );
  const toolsLink = copy.links.find((item) => item.href === "/#image-tools");
  const resourcesLink = copy.links.find((item) => item.href === "/#resources");
  const toolsLabel = toolsLink?.label ?? localeFallbackCopy[locale].toolsLabel;
  const resourcesLabel = resourcesLink?.label ?? copy.resourcesMenu.label ?? localeFallbackCopy[locale].resourcesLabel;
  const localizedImageToolsHref = localizePath(locale, "/#image-tools");
  const localizedResourcesHref = localizePath(locale, "/#resources");

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const targetNode = event.target as Node;
      const clickedInsideToolsMenu = desktopToolsRef.current?.contains(targetNode) ?? false;
      const clickedInsideResourcesMenu = desktopResourcesRef.current?.contains(targetNode) ?? false;

      if (!clickedInsideToolsMenu) {
        setDesktopToolsOpen(false);
      }
      if (!clickedInsideResourcesMenu) {
        setDesktopResourcesOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDesktopToolsOpen(false);
        setDesktopResourcesOpen(false);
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
      className="sticky top-0 z-50 px-4 pt-4 md:px-6 xl:px-8"
    >
      <div className="mx-auto w-full max-w-[1320px]">
        <nav
          aria-label={copy.ariaLabel}
          className="relative flex items-center justify-between rounded-[22px] border border-[color:var(--v0-nav-border)] bg-[#0f1115]/96 px-5 py-2.5 shadow-[0_12px_32px_-24px_rgba(0,0,0,0.55)] backdrop-blur-md lg:px-6 xl:px-7"
        >
          <Link href={localizePath(locale, "/")} className="flex items-center gap-3">
            <BrandMark />
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-white">{copy.brandName}</p>
              <p className="mt-0.5 text-xs text-zinc-500">{copy.brandTagline}</p>
            </div>
          </Link>

          <div className="hidden items-center gap-1 xl:flex">
            {links.map((item) => {
              if (item.href === localizedImageToolsHref) {
                return (
                  <div
                    key={item.href}
                    ref={desktopToolsRef}
                    className="relative"
                    onMouseEnter={() => {
                      setDesktopToolsOpen(true);
                      setDesktopResourcesOpen(false);
                    }}
                    onMouseLeave={() => setDesktopToolsOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setDesktopToolsOpen((value) => {
                          const nextValue = !value;
                          if (nextValue) {
                            setDesktopResourcesOpen(false);
                          }
                          return nextValue;
                        })
                      }
                      className="relative inline-flex h-9 items-center gap-1 rounded-lg px-3.5 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
                      aria-expanded={desktopToolsOpen}
                      aria-haspopup="menu"
                    >
                      <span className="relative z-10">{toolsLabel}</span>
                      <ChevronDown className={["relative z-10 h-4 w-4 transition", desktopToolsOpen ? "rotate-180" : ""].join(" ")} />
                    </button>

                    <AnimatePresence>
                      {desktopToolsOpen ? (
                        <motion.div
                          initial={{ opacity: 0, y: -8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.98 }}
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute left-0 top-[calc(100%+10px)] z-50 w-[280px] rounded-2xl border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-strong)] p-2 shadow-[var(--v0-shadow)] backdrop-blur-xl"
                          role="menu"
                          aria-label={toolsLabel}
                        >
                          {toolMenuItems.map((toolItem) => (
                            <Link
                              key={toolItem.slug}
                              href={toolItem.href}
                              onClick={() => setDesktopToolsOpen(false)}
                              className="block rounded-xl px-3 py-2.5 transition hover:bg-[color:var(--v0-panel-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
                              role="menuitem"
                            >
                              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">{toolItem.eyebrow}</p>
                              <p className="mt-1 text-sm font-semibold text-[color:var(--v0-text)]">{toolItem.title}</p>
                            </Link>
                          ))}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              }

              if (item.href === localizedResourcesHref) {
                return (
                  <div
                    key={item.href}
                    ref={desktopResourcesRef}
                    className="relative"
                    onMouseEnter={() => {
                      setDesktopResourcesOpen(true);
                      setDesktopToolsOpen(false);
                    }}
                    onMouseLeave={() => setDesktopResourcesOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setDesktopResourcesOpen((value) => {
                          const nextValue = !value;
                          if (nextValue) {
                            setDesktopToolsOpen(false);
                          }
                          return nextValue;
                        })
                      }
                      className="relative inline-flex h-9 items-center gap-1 rounded-lg px-3.5 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
                      aria-expanded={desktopResourcesOpen}
                      aria-haspopup="menu"
                    >
                      <span className="relative z-10">{resourcesLabel}</span>
                      <ChevronDown className={["relative z-10 h-4 w-4 transition", desktopResourcesOpen ? "rotate-180" : ""].join(" ")} />
                    </button>

                    <AnimatePresence>
                      {desktopResourcesOpen ? (
                        <motion.div
                          initial={{ opacity: 0, y: -8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.98 }}
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute left-0 top-[calc(100%+10px)] z-50 w-[220px] rounded-2xl border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-strong)] p-2 shadow-[var(--v0-shadow)] backdrop-blur-xl"
                          role="menu"
                          aria-label={resourcesLabel}
                        >
                          {resourcesMenuItems.map((resourceItem) => (
                            <Link
                              key={resourceItem.href}
                              href={resourceItem.href}
                              onClick={() => setDesktopResourcesOpen(false)}
                              className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
                              role="menuitem"
                            >
                              {resourceItem.label}
                            </Link>
                          ))}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="relative inline-flex h-9 items-center rounded-lg px-3.5 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
                >
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="hidden items-center gap-1.5 lg:flex">
            <ThemeToggle locale={locale} compact tone="inverse" />
            <LocaleSwitcher locale={locale} label={copy.languageLabel} compact tone="inverse" />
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
            className="grid h-10 w-10 place-items-center rounded-xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] text-[color:var(--v0-text-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)] md:hidden"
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
            className="mt-3 rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-strong)] p-4 shadow-[var(--v0-shadow)] backdrop-blur-md md:hidden"
          >
            <div className="grid gap-2">
              <ThemeToggle locale={locale} compact />
              <LocaleSwitcher locale={locale} label={copy.languageLabel} compact onNavigate={() => setMobileMenuOpen(false)} />

              {links.map((item) => {
                if (item.href === localizedImageToolsHref) {
                  return (
                    <div key={item.href} className="grid gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileToolsOpen((value) => !value);
                          setMobileResourcesOpen(false);
                        }}
                        className="flex items-center justify-between rounded-2xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:border-[color:var(--v0-border-strong)] hover:text-[color:var(--v0-text)]"
                        aria-expanded={mobileToolsOpen}
                      >
                        <span>{toolsLabel}</span>
                        <ChevronDown className={["h-4 w-4 transition", mobileToolsOpen ? "rotate-180" : ""].join(" ")} />
                      </button>

                      <AnimatePresence initial={false}>
                        {mobileToolsOpen ? (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden rounded-2xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)]"
                          >
                            <div className="grid gap-1 p-2">
                              {toolMenuItems.map((toolItem) => (
                                <Link
                                  key={toolItem.slug}
                                  href={toolItem.href}
                                  onClick={() => {
                                    setMobileMenuOpen(false);
                                    setMobileToolsOpen(false);
                                  }}
                                  className="rounded-xl px-3 py-2.5 text-sm text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)]"
                                >
                                  <p className="text-[11px] uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{toolItem.eyebrow}</p>
                                  <p className="mt-1 font-medium">{toolItem.title}</p>
                                </Link>
                              ))}
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  );
                }

                if (item.href === localizedResourcesHref) {
                  return (
                    <div key={item.href} className="grid gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileResourcesOpen((value) => !value);
                          setMobileToolsOpen(false);
                        }}
                        className="flex items-center justify-between rounded-2xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:border-[color:var(--v0-border-strong)] hover:text-[color:var(--v0-text)]"
                        aria-expanded={mobileResourcesOpen}
                      >
                        <span>{resourcesLabel}</span>
                        <ChevronDown className={["h-4 w-4 transition", mobileResourcesOpen ? "rotate-180" : ""].join(" ")} />
                      </button>

                      <AnimatePresence initial={false}>
                        {mobileResourcesOpen ? (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden rounded-2xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)]"
                          >
                            <div className="grid gap-1 p-2">
                              {resourcesMenuItems.map((resourceItem) => (
                                <Link
                                  key={resourceItem.href}
                                  href={resourceItem.href}
                                  onClick={() => {
                                    setMobileMenuOpen(false);
                                    setMobileResourcesOpen(false);
                                  }}
                                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)]"
                                >
                                  {resourceItem.label}
                                </Link>
                              ))}
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-2xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:border-[color:var(--v0-border-strong)] hover:text-[color:var(--v0-text)]"
                  >
                    {item.label}
                  </Link>
                );
              })}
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
