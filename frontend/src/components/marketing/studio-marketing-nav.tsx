"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { getV0SiteCopy } from "@/config/v0-content";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

export type StudioMarketingNavItem = "home" | "features" | "tools" | "pricing" | "resources";

type StudioNavCopy = {
  home: string;
  features: string;
  tools: string;
  pricing: string;
  resources: string;
  faq: string;
  blogs: string;
  login: string;
  start: string;
  menu: string;
};

const studioNavCopyByLocale: Record<string, StudioNavCopy> = {
  en: {
    home: "Home",
    features: "Features",
    tools: "Tools",
    pricing: "Pricing",
    resources: "Resources",
    faq: "FAQ",
    blogs: "Blogs",
    login: "Log in",
    start: "Start now",
    menu: "Menu",
  },
  "zh-CN": {
    home: "首页",
    features: "功能",
    tools: "工具",
    pricing: "价格",
    resources: "资源",
    faq: "FAQ",
    blogs: "Blogs",
    login: "登录",
    start: "开始使用",
    menu: "菜单",
  },
  fr: {
    home: "Accueil",
    features: "Fonctionnalités",
    tools: "Outils",
    pricing: "Tarifs",
    resources: "Ressources",
    faq: "FAQ",
    blogs: "Blogs",
    login: "Connexion",
    start: "Commencer",
    menu: "Menu",
  },
  es: {
    home: "Inicio",
    features: "Funciones",
    tools: "Herramientas",
    pricing: "Precios",
    resources: "Recursos",
    faq: "FAQ",
    blogs: "Blogs",
    login: "Entrar",
    start: "Empezar",
    menu: "Menú",
  },
};

function getStudioNavCopy(locale: Locale): StudioNavCopy {
  return studioNavCopyByLocale[locale] ?? studioNavCopyByLocale.en;
}

function resolveNavLinkClass(active: boolean): string {
  return active ? "studio-home-nav-link studio-home-nav-link-active" : "studio-home-nav-link";
}

export function StudioMarketingNav({ locale, activeItem }: { locale: Locale; activeItem?: StudioMarketingNavItem }) {
  const copy = getStudioNavCopy(locale);
  const siteCopy = getV0SiteCopy(locale);
  const [isResourcesOpen, setIsResourcesOpen] = useState(false);
  const resourcesMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (!resourcesMenuRef.current) {
        return;
      }
      const target = event.target as Node | null;
      if (target && !resourcesMenuRef.current.contains(target)) {
        setIsResourcesOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsResourcesOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-[rgba(96,118,154,0.12)] bg-[rgba(252,254,255,0.9)] backdrop-blur-md">
      <div className="mx-auto grid w-full max-w-[1640px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 py-5 md:px-8 lg:px-12">
        <div className="justify-self-start">
          <p className="text-[1.75rem] font-semibold tracking-[-0.045em] text-[color:var(--v0-text)]">AITOOL Studio</p>
        </div>

        <nav aria-label={siteCopy.navigation.ariaLabel} className="hidden items-center gap-9 justify-self-center lg:flex">
          <Link href={localizePath(locale, "/")} className={resolveNavLinkClass(activeItem === "home")}>
            {copy.home}
          </Link>
          <Link href={localizePath(locale, "/#value")} className={resolveNavLinkClass(activeItem === "features")}>
            {copy.features}
          </Link>
          <Link href={localizePath(locale, "/#image-tools")} className={resolveNavLinkClass(activeItem === "tools")}>
            {copy.tools}
          </Link>
          <Link href={localizePath(locale, "/pricing")} className={resolveNavLinkClass(activeItem === "pricing")}>
            {copy.pricing}
          </Link>
          <div
            ref={resourcesMenuRef}
            className="relative"
          >
            <button
              type="button"
              className={[
                "studio-home-nav-link inline-flex items-center gap-1.5",
                activeItem === "resources" ? "studio-home-nav-link-active" : "",
              ].join(" ")}
              aria-haspopup="menu"
              aria-expanded={isResourcesOpen}
              onClick={() => setIsResourcesOpen((open) => !open)}
            >
              {copy.resources}
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <div
              className={[
                "absolute left-1/2 top-[calc(100%+10px)] z-30 grid min-w-[176px] -translate-x-1/2 gap-1 rounded-2xl border border-[color:var(--v0-border)] bg-white p-2 shadow-[0_24px_48px_-34px_rgba(48,72,112,0.25)] transition duration-150",
                isResourcesOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0",
              ].join(" ")}
              role="menu"
              aria-label={copy.resources}
            >
              <Link
                href={localizePath(locale, "/faq")}
                className="block rounded-xl px-3 py-2 text-[15px] font-medium text-[color:var(--v0-text-2)] transition hover:bg-[rgba(242,247,255,0.9)] hover:text-[color:var(--v0-text)]"
                role="menuitem"
                onClick={() => setIsResourcesOpen(false)}
              >
                {copy.faq}
              </Link>
              <Link
                href={localizePath(locale, "/blogs")}
                className="block rounded-xl px-3 py-2 text-[15px] font-medium text-[color:var(--v0-text-2)] transition hover:bg-[rgba(242,247,255,0.9)] hover:text-[color:var(--v0-text)]"
                role="menuitem"
                onClick={() => setIsResourcesOpen(false)}
              >
                {copy.blogs}
              </Link>
            </div>
          </div>
        </nav>

        <div className="hidden items-center gap-5 justify-self-end md:flex">
          <LocaleSwitcher locale={locale} label={siteCopy.navigation.languageLabel} compact tone="studio" />
          <Link
            href={localizePath(locale, "/login")}
            className="inline-flex h-10 items-center justify-center text-[15px] font-medium text-[color:var(--v0-text)] transition opacity-80 hover:opacity-100"
          >
            {copy.login}
          </Link>
          <Link href={localizePath(locale, "/workspace")} className="studio-home-dark-button h-11 rounded-[12px] px-6">
            {copy.start}
          </Link>
        </div>

        <details className="justify-self-end md:hidden">
          <summary
            aria-label={siteCopy.navigation.ariaLabel}
            role="button"
            className="list-none rounded-xl border border-[color:var(--v0-border)] bg-white px-4 py-2.5 text-sm font-medium text-[color:var(--v0-text)]"
          >
            {copy.menu}
          </summary>
          <div className="absolute right-5 top-[calc(100%+8px)] z-20 grid min-w-[220px] gap-2 rounded-[20px] border border-[color:var(--v0-border)] bg-[rgba(250,252,255,0.98)] p-3 shadow-[0_24px_48px_-34px_rgba(48,72,112,0.22)]">
            <div className="mb-1 flex items-center justify-end">
              <LocaleSwitcher locale={locale} label={siteCopy.navigation.languageLabel} compact tone="studio" />
            </div>
            <Link href={localizePath(locale, "/")} className="studio-home-mobile-link">
              {copy.home}
            </Link>
            <Link href={localizePath(locale, "/#value")} className="studio-home-mobile-link">
              {copy.features}
            </Link>
            <Link href={localizePath(locale, "/#image-tools")} className="studio-home-mobile-link">
              {copy.tools}
            </Link>
            <Link href={localizePath(locale, "/pricing")} className="studio-home-mobile-link">
              {copy.pricing}
            </Link>
            <div className="mt-1 border-t border-[color:var(--v0-border)] pt-2">
              <p className="px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] text-[color:var(--v0-text-3)]">
                {copy.resources}
              </p>
              <Link href={localizePath(locale, "/faq")} className="studio-home-mobile-link">
                {copy.faq}
              </Link>
              <Link href={localizePath(locale, "/blogs")} className="studio-home-mobile-link">
                {copy.blogs}
              </Link>
            </div>
            <div className="mt-2 grid gap-2 border-t border-[color:var(--v0-border)] pt-2">
              <Link href={localizePath(locale, "/login")} className="studio-home-mobile-link">
                {copy.login}
              </Link>
              <Link href={localizePath(locale, "/workspace")} className="studio-home-dark-button justify-center">
                {copy.start}
              </Link>
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
