"use client";

import Link from "next/link";
import { motion } from "framer-motion";

import { getV0SiteCopy } from "@/config/v0-content";
import { localizePath } from "@/lib/i18n";
import type { Locale } from "@/types/marketing";

function BrandMark({ className = "h-8 w-8 rounded-xl text-sm" }: { className?: string }) {
  return (
    <span className={`grid place-items-center bg-gradient-to-br from-cyan-400 to-blue-500 font-bold text-white shadow-[0_18px_36px_-18px_rgba(82,185,255,0.76)] ${className}`}>
      A
    </span>
  );
}

function FooterLink({
  locale,
  href,
  label,
  external = false,
  className,
}: {
  locale: Locale;
  href?: string;
  label: string;
  external?: boolean;
  className?: string;
}) {
  const classes = className ?? "text-base text-[color:var(--v0-text-3)] transition hover:text-[color:var(--v0-text)]";

  if (!href) {
    return <span className={classes}>{label}</span>;
  }

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        {label}
      </a>
    );
  }

  return (
    <Link href={localizePath(locale, href)} className={classes}>
      {label}
    </Link>
  );
}

function SharedFooter({ locale }: { locale: Locale }) {
  const copy = getV0SiteCopy(locale);
  const footer = copy.footer;
  const nav = copy.navigation;

  return (
    <footer className="px-4 pb-10 pt-8 md:px-8 md:pt-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
        className="mx-auto w-full max-w-6xl px-2 py-2"
      >
        <div className="grid gap-10 lg:grid-cols-[1.05fr_repeat(4,minmax(0,0.72fr))]">
          <div className="max-w-[300px] space-y-5">
            <div className="flex items-center gap-3">
              <BrandMark className="h-12 w-12 rounded-full text-xl" />
              <p className="text-2xl font-semibold tracking-[-0.04em] text-[color:var(--v0-text)]">{nav.brandName}</p>
            </div>
            <p className="text-base leading-8 text-[color:var(--v0-text-2)]">
              {footer.description}
            </p>
          </div>

          {footer.columns.map((column) => (
            <div key={column.title} className="space-y-4">
              <p className="text-lg font-semibold tracking-[-0.03em] text-[color:var(--v0-text)]">{column.title}</p>
              <div className="grid gap-3.5">
                {column.links.map((link) => (
                  <FooterLink
                    key={`${column.title}-${link.label}`}
                    locale={locale}
                    href={link.href}
                    external={link.external}
                    label={link.label}
                    className="text-[15px] text-[color:var(--v0-text-3)] transition hover:text-[color:var(--v0-text)]"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-9 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--v0-border-strong)_70%,transparent),transparent)]" />

        <div className="mt-6 flex flex-col gap-4 text-sm text-[color:var(--v0-text-3)] md:flex-row md:items-center md:justify-between">
          <p>{footer.copyright}</p>
          <div className="flex flex-wrap items-center gap-6">
            {footer.socialLinks.map((link) => (
              <FooterLink
                key={link.label}
                locale={locale}
                href={link.href}
                external={link.external}
                label={link.label}
                className="text-[15px] text-[color:var(--v0-text-3)] transition hover:text-[color:var(--v0-text)]"
              />
            ))}
          </div>
        </div>
      </motion.div>
    </footer>
  );
}

export function LandingFooter({ locale }: { locale: Locale }) {
  return <SharedFooter locale={locale} />;
}

export function WorkbenchFooter({ locale }: { locale: Locale }) {
  return <SharedFooter locale={locale} />;
}

export function SiteFooter({ locale }: { locale: Locale }) {
  return <SharedFooter locale={locale} />;
}
