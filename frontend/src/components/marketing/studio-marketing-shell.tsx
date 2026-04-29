import type { ReactNode } from "react";
import Link from "next/link";

import { LandingFooter } from "@/components/layout/site-footer";
import { getCmsOpsConfig } from "@/lib/cms/payload-service";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

import { StudioMarketingNav, type StudioMarketingNavItem } from "./studio-marketing-nav";

function resolveAnnouncementHref(locale: Locale, href: string): string {
  if (/^https?:\/\//i.test(href)) {
    return href;
  }
  return localizePath(locale, href);
}

export async function StudioMarketingShell({
  locale,
  activeItem,
  children,
}: {
  locale: Locale;
  activeItem?: StudioMarketingNavItem;
  children: ReactNode;
}) {
  const opsConfig = await getCmsOpsConfig(locale);
  const announcementBar = opsConfig?.announcementBar ?? null;

  return (
    <div className="studio-home-shell">
      {announcementBar ? (
        <div className="border-b border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-2 text-center text-xs text-[color:var(--v0-text-2)] md:text-sm">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-2">
            <span>{announcementBar.text}</span>
            {announcementBar.href ? (
              <Link
                href={resolveAnnouncementHref(locale, announcementBar.href)}
                className="font-semibold text-[color:var(--v0-accent)] underline-offset-4 hover:underline"
              >
                {announcementBar.ctaLabel ?? "Learn more"}
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
      <StudioMarketingNav locale={locale} activeItem={activeItem} />
      <main>{children}</main>
      <LandingFooter locale={locale} />
    </div>
  );
}
