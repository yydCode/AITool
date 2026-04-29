"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CreditCard, LayoutGrid, LogOut, Sparkles, Wallet } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useOptionalAuth } from "@/hooks/use-auth";
import { localizePath } from "@/lib/i18n";
import { createCheckoutSession, createPortalSession, fetchSubscriptionSnapshot } from "@/services/billing";
import type { BillingProduct, SubscriptionSnapshot } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

interface HeaderAccountMenuProps {
  locale: Locale;
  workspaceLabel: string;
  logoutLabel: string;
  creditsLabel: string;
}

const billingCopyByLocale: Record<
  Locale,
  {
    subscriptionLabel: string;
    accountLabel: string;
    upgradeLabel: string;
    buyCreditsLabel: string;
    manageBillingLabel: string;
    processingLabel: string;
    failedLabel: string;
  }
> = {
  en: {
    subscriptionLabel: "Subscription",
    accountLabel: "Account",
    upgradeLabel: "Upgrade To Pro",
    buyCreditsLabel: "Buy Credits",
    manageBillingLabel: "Manage Billing",
    processingLabel: "Processing...",
    failedLabel: "Billing action failed. Please try again.",
  },
  "zh-CN": {
    subscriptionLabel: "订阅状态",
    accountLabel: "账户中心",
    upgradeLabel: "升级 Pro",
    buyCreditsLabel: "购买点数包",
    manageBillingLabel: "管理账单",
    processingLabel: "处理中...",
    failedLabel: "计费操作失败，请稍后重试。",
  },
  fr: {
    subscriptionLabel: "Abonnement",
    accountLabel: "Compte",
    upgradeLabel: "Passer en Pro",
    buyCreditsLabel: "Acheter des crédits",
    manageBillingLabel: "Gérer la facturation",
    processingLabel: "Traitement...",
    failedLabel: "Échec de l'action de facturation. Réessayez.",
  },
  es: {
    subscriptionLabel: "Suscripción",
    accountLabel: "Cuenta",
    upgradeLabel: "Mejorar a Pro",
    buyCreditsLabel: "Comprar créditos",
    manageBillingLabel: "Gestionar facturación",
    processingLabel: "Procesando...",
    failedLabel: "Error en la acción de facturación. Inténtalo de nuevo.",
  },
};

/**
 * 登录态导航采用主流 SaaS 的“账户入口 + 下拉菜单”结构。
 *
 * 设计意图：
 * 1. 顶栏主轴尽量只保留“语言 + 账户入口”，避免登录后右侧过于拥挤。
 * 2. 额度信息归并到账户信息卡片，用户在同一处就能看到身份与额度。
 * 3. 菜单内补齐计费入口，形成“升级订阅 + 点数包 + 账单管理”闭环。
 */
export function HeaderAccountMenu({ locale, workspaceLabel, logoutLabel, creditsLabel }: HeaderAccountMenuProps) {
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;
  const token = auth?.token ?? null;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [billingBusyAction, setBillingBusyAction] = useState<"subscription" | "credit_pack" | "portal" | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionSnapshot | null>(null);
  const billingCopy = billingCopyByLocale[locale];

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

  useEffect(() => {
    if (!menuOpen || !token) {
      return;
    }

    let cancelled = false;
    void fetchSubscriptionSnapshot(token, locale)
      .then((snapshot) => {
        if (!cancelled) {
          setSubscription(snapshot);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSubscription(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [locale, menuOpen, token]);

  const startCheckout = async (product: BillingProduct, actionKey: "subscription" | "credit_pack") => {
    if (!token) {
      setBillingError(billingCopy.failedLabel);
      return;
    }

    setBillingError(null);
    setBillingBusyAction(actionKey);
    try {
      const currentUrl = window.location.href;
      const payload = await createCheckoutSession(
        {
          product,
          success_url: currentUrl,
          cancel_url: currentUrl,
        },
        token,
        locale,
      );
      window.location.assign(payload.checkout_url);
    } catch {
      setBillingError(billingCopy.failedLabel);
      setBillingBusyAction(null);
    }
  };

  const openBillingPortal = async () => {
    if (!token) {
      setBillingError(billingCopy.failedLabel);
      return;
    }

    setBillingError(null);
    setBillingBusyAction("portal");
    try {
      const payload = await createPortalSession(
        {
          return_url: window.location.href,
        },
        token,
        locale,
      );
      window.location.assign(payload.portal_url);
    } catch {
      setBillingError(billingCopy.failedLabel);
      setBillingBusyAction(null);
    }
  };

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
            className="absolute right-0 top-[calc(100%+12px)] z-50 w-[320px] rounded-[24px] border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-strong)] p-2.5 shadow-[var(--v0-shadow)] backdrop-blur-xl"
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
              <div className="mt-2 flex items-center justify-between rounded-xl border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] px-3 py-2 text-xs text-[color:var(--v0-text-2)]">
                <span>{billingCopy.subscriptionLabel}</span>
                <span className="font-semibold uppercase tracking-[0.08em] text-[color:var(--v0-text)]">{subscription?.status ?? "inactive"}</span>
              </div>
            </div>

            <div className="mt-2 grid gap-1">
              <Link
                href={localizePath(locale, "/account")}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between rounded-[18px] px-3.5 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--v0-border-strong)]"
                role="menuitem"
              >
                <span className="inline-flex items-center gap-3">
                  <Wallet className="h-4 w-4 text-[color:var(--v0-text-3)]" />
                  <span>{billingCopy.accountLabel}</span>
                </span>
              </Link>

              <Link
                href={localizePath(locale, "/workspace")}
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
                onClick={() => void startCheckout("subscription_pro", "subscription")}
                disabled={billingBusyAction !== null}
                className="flex items-center gap-3 rounded-[18px] px-3.5 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)] disabled:cursor-not-allowed disabled:opacity-60"
                role="menuitem"
              >
                <CreditCard className="h-4 w-4 text-[color:var(--v0-text-3)]" />
                <span>{billingBusyAction === "subscription" ? billingCopy.processingLabel : billingCopy.upgradeLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => void startCheckout("credit_pack_small", "credit_pack")}
                disabled={billingBusyAction !== null}
                className="flex items-center gap-3 rounded-[18px] px-3.5 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)] disabled:cursor-not-allowed disabled:opacity-60"
                role="menuitem"
              >
                <Wallet className="h-4 w-4 text-[color:var(--v0-text-3)]" />
                <span>{billingBusyAction === "credit_pack" ? billingCopy.processingLabel : billingCopy.buyCreditsLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => void openBillingPortal()}
                disabled={billingBusyAction !== null}
                className="flex items-center gap-3 rounded-[18px] px-3.5 py-3 text-sm font-medium text-[color:var(--v0-text-2)] transition hover:bg-[color:var(--v0-panel-muted)] hover:text-[color:var(--v0-text)] disabled:cursor-not-allowed disabled:opacity-60"
                role="menuitem"
              >
                <CreditCard className="h-4 w-4 text-[color:var(--v0-text-3)]" />
                <span>{billingBusyAction === "portal" ? billingCopy.processingLabel : billingCopy.manageBillingLabel}</span>
              </button>

              {billingError ? <p className="px-3.5 py-2 text-xs text-rose-300">{billingError}</p> : null}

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
