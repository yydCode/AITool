"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { siteHeaderConfig } from "@/config/marketing";
import { useAuth } from "@/hooks/use-auth";
import type { BilingualText, MarketingLink } from "@/types/marketing";

function BilingualLabel({ text, compact = false }: { text: BilingualText; compact?: boolean }) {
  return (
    <span className="flex flex-col leading-tight">
      <span className={compact ? "text-xs font-semibold" : "text-[13px] font-semibold"}>{text.en}</span>
      <span className={compact ? "text-[10px] opacity-75" : "mt-0.5 text-[11px] opacity-70"}>{text.zh}</span>
    </span>
  );
}

function BilingualLinkLabel({ link, compact = false }: { link: MarketingLink; compact?: boolean }) {
  return <BilingualLabel text={{ en: link.en, zh: link.zh }} compact={compact} />;
}

export function SiteHeader() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const path = pathname || "/";

  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const closeMobileMenu = () => setMobileOpen(false);

  const getLinkClass = (href: string) => {
    const active = href === "/" ? path === "/" : path.startsWith(href);
    return active
      ? "rounded-xl border border-[var(--line-strong)] bg-[rgba(39,64,104,0.08)] px-3 py-2 text-[var(--ink-primary)]"
      : "rounded-xl border border-transparent px-3 py-2 text-[var(--ink-secondary)] hover:border-[var(--line-soft)] hover:bg-[rgba(39,64,104,0.04)] hover:text-[var(--ink-primary)]";
  };

  return (
    <div className="sticky top-0 z-50">
      {showAnnouncement ? (
        <div className="border-b border-[var(--line-soft)] bg-[var(--ink-primary)] px-4 py-2 text-white md:px-8">
          <div className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3 text-xs">
            <p className="flex items-center gap-2 text-white/90">
              <span>{siteHeaderConfig.announcement.message.en}</span>
              <span className="hidden text-white/70 md:inline">· {siteHeaderConfig.announcement.message.zh}</span>
            </p>
            <div className="flex items-center gap-2">
              <Link
                href={siteHeaderConfig.announcement.cta.href}
                className="rounded-md bg-white/14 px-2.5 py-1 font-semibold"
                onClick={closeMobileMenu}
              >
                {siteHeaderConfig.announcement.cta.en}
              </Link>
              <button
                type="button"
                aria-label={siteHeaderConfig.announcement.dismissLabel}
                className="rounded-md border border-white/20 px-2 py-1 text-[10px] text-white/80 hover:bg-white/10"
                onClick={() => setShowAnnouncement(false)}
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <header
        className={[
          "border-b transition",
          isScrolled
            ? "border-[var(--line-soft)] bg-white/88 backdrop-blur"
            : "border-transparent bg-white/72 backdrop-blur",
        ].join(" ")}
      >
        <div className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="切换移动导航"
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-soft)] text-[var(--ink-primary)] lg:hidden"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span className="text-lg leading-none">{mobileOpen ? "×" : "☰"}</span>
            </button>

            <Link href="/" className="rounded-xl px-1 py-1 text-[var(--ink-primary)]" onClick={closeMobileMenu}>
              <BilingualLabel text={siteHeaderConfig.brand} />
            </Link>
          </div>

          <nav className="hidden items-center gap-1 lg:flex">
            {siteHeaderConfig.primaryLinks.map((link) => (
              <Link key={link.href} href={link.href} className={getLinkClass(link.href)} onClick={closeMobileMenu}>
                <BilingualLinkLabel link={link} />
              </Link>
            ))}

            {siteHeaderConfig.dropdowns.map((menu) => (
              <div key={menu.id} className="group relative">
                <button
                  type="button"
                  className="flex items-center gap-1 rounded-xl px-3 py-2 text-[13px] font-semibold text-[var(--ink-secondary)] hover:bg-[rgba(39,64,104,0.04)] hover:text-[var(--ink-primary)]"
                >
                  <span>{menu.label.en}</span>
                  <span className="text-[10px] text-[var(--ink-subtle)]">{menu.label.zh}</span>
                </button>
                <div className="pointer-events-none absolute left-0 top-[calc(100%+8px)] z-20 w-[420px] opacity-0 transition duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100">
                  <div className="rounded-2xl border border-[var(--line-soft)] bg-white p-3 shadow-[var(--hero-shadow)]">
                    <div className="grid gap-2">
                      {menu.items.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="rounded-xl border border-transparent p-3 transition hover:border-[var(--line-soft)] hover:bg-[var(--surface-soft)]"
                          onClick={closeMobileMenu}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-semibold text-[var(--ink-primary)]">{item.en}</span>
                            <span className="text-xs text-[var(--ink-subtle)]">{item.zh}</span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--ink-secondary)]">{item.description.en}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Link href={siteHeaderConfig.userCtas.workspace.href} className="cap-btn cap-btn-secondary" onClick={closeMobileMenu}>
                  <BilingualLinkLabel link={siteHeaderConfig.userCtas.workspace} compact />
                </Link>
                <span className="max-w-[220px] truncate text-xs text-[var(--ink-tertiary)]">
                  {user.email} · {user.credits} credits
                </span>
                <button
                  type="button"
                  className="cap-btn cap-btn-secondary !px-3"
                  onClick={logout}
                >
                  <span>Logout</span>
                  <span className="text-[10px] opacity-80">退出</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3 py-2 text-sm text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  onClick={closeMobileMenu}
                >
                  登录 / Log in
                </Link>
                <Link href={siteHeaderConfig.guestCtas.primary.href} className="cap-btn cap-btn-secondary" onClick={closeMobileMenu}>
                  <BilingualLinkLabel link={siteHeaderConfig.guestCtas.primary} compact />
                </Link>
                <Link href={siteHeaderConfig.guestCtas.secondary.href} className="cap-btn cap-btn-primary" onClick={closeMobileMenu}>
                  <BilingualLinkLabel link={siteHeaderConfig.guestCtas.secondary} compact />
                </Link>
              </>
            )}
          </div>
        </div>

        {mobileOpen ? (
          <div className="border-t border-[var(--line-soft)] bg-white px-4 pb-4 pt-3 lg:hidden md:px-8">
            <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-3">
              {siteHeaderConfig.primaryLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-xl border border-[var(--line-soft)] px-4 py-3 text-[var(--ink-primary)]"
                  onClick={closeMobileMenu}
                >
                  <BilingualLinkLabel link={link} />
                </Link>
              ))}

              {siteHeaderConfig.dropdowns.map((menu) => (
                <div key={menu.id} className="rounded-2xl border border-[var(--line-soft)] p-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-subtle)]">
                    {menu.label.en} · {menu.label.zh}
                  </p>
                  <div className="mt-2 grid gap-2">
                    {menu.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="rounded-xl bg-[var(--surface-soft)] px-3 py-2"
                        onClick={closeMobileMenu}
                      >
                        <p className="text-sm font-semibold text-[var(--ink-primary)]">{item.en}</p>
                        <p className="text-xs text-[var(--ink-tertiary)]">{item.zh}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}

              {user ? (
                <>
                  <Link href={siteHeaderConfig.userCtas.workspace.href} className="cap-btn cap-btn-primary" onClick={closeMobileMenu}>
                    <BilingualLinkLabel link={siteHeaderConfig.userCtas.workspace} compact />
                  </Link>
                  <button type="button" className="cap-btn cap-btn-secondary" onClick={logout}>
                    <span>Logout</span>
                    <span className="text-[10px] opacity-80">退出</span>
                  </button>
                </>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Link href={siteHeaderConfig.guestCtas.primary.href} className="cap-btn cap-btn-secondary" onClick={closeMobileMenu}>
                    <BilingualLinkLabel link={siteHeaderConfig.guestCtas.primary} compact />
                  </Link>
                  <Link href={siteHeaderConfig.guestCtas.secondary.href} className="cap-btn cap-btn-primary" onClick={closeMobileMenu}>
                    <BilingualLinkLabel link={siteHeaderConfig.guestCtas.secondary} compact />
                  </Link>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </header>
    </div>
  );
}
