"use client";

import Link from "next/link";
import { Clock3, Coins, History, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { WorkspaceAuthGuard } from "@/components/auth/workspace-auth-guard";
import { useAuth } from "@/hooks/use-auth";
import { localizePath } from "@/lib/i18n";
import { fetchAccountHistory } from "@/services/account";
import type { UsageRecord } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

const accountCopyByLocale: Record<
  Locale,
  {
    title: string;
    description: string;
    credits: string;
    plan: string;
    history: string;
    openWorkspace: string;
    buyCredits: string;
    recentRuns: string;
    empty: string;
    loading: string;
    failed: string;
    latency: string;
    status: string;
  }
> = {
  en: {
    title: "Account",
    description: "Keep the post-purchase loop simple: credits, recent runs, and the fastest path back into the workspace.",
    credits: "Credits",
    plan: "Plan",
    history: "Recent runs",
    openWorkspace: "Open workspace",
    buyCredits: "Buy credits",
    recentRuns: "Recent execution history",
    empty: "No runs yet. Start with one image task and your history will appear here.",
    loading: "Loading account history...",
    failed: "Failed to load history. Please refresh and try again.",
    latency: "Latency",
    status: "Status",
  },
  "zh-CN": {
    title: "账户中心",
    description: "把执行后的复用路径做简单：看余额、看最近记录，然后快速回到工作台继续处理。",
    credits: "积分余额",
    plan: "当前套餐",
    history: "最近执行",
    openWorkspace: "打开工作台",
    buyCredits: "购买积分",
    recentRuns: "最近执行记录",
    empty: "你还没有执行记录。先完成一次图片任务，这里就会出现历史。",
    loading: "正在加载账户记录...",
    failed: "加载历史失败，请刷新后重试。",
    latency: "耗时",
    status: "状态",
  },
  fr: {
    title: "Compte",
    description: "Gardez la boucle simple après l’achat : crédits, exécutions récentes et retour rapide au workspace.",
    credits: "Crédits",
    plan: "Plan",
    history: "Exécutions récentes",
    openWorkspace: "Ouvrir le workspace",
    buyCredits: "Acheter des crédits",
    recentRuns: "Historique récent",
    empty: "Aucune exécution pour le moment.",
    loading: "Chargement de l’historique...",
    failed: "Impossible de charger l’historique.",
    latency: "Latence",
    status: "Statut",
  },
  es: {
    title: "Cuenta",
    description: "Mantén simple el ciclo posterior a la compra: créditos, ejecuciones recientes y regreso rápido al workspace.",
    credits: "Créditos",
    plan: "Plan",
    history: "Ejecuciones recientes",
    openWorkspace: "Abrir workspace",
    buyCredits: "Comprar créditos",
    recentRuns: "Historial reciente",
    empty: "Todavía no hay ejecuciones.",
    loading: "Cargando historial...",
    failed: "No se pudo cargar el historial.",
    latency: "Latencia",
    status: "Estado",
  },
};

function formatDate(value: string, locale: Locale): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function formatCost(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatHistoryLabel(item: UsageRecord): string {
  const slug = item.capability_slug ?? item.tool_slug ?? "workspace-job";
  return slug.replaceAll("-", " ");
}

export function AccountPageView({ locale }: { locale: Locale }) {
  const { token, user } = useAuth();
  const copy = accountCopyByLocale[locale];
  const [items, setItems] = useState<UsageRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;

    void fetchAccountHistory(token, locale, 8)
      .then((response) => {
        if (cancelled) {
          return;
        }
        setItems(response.items);
        setTotal(response.total);
        setLoading(false);
        setError(null);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setError(copy.failed);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [copy.failed, locale, token]);

  return (
    <WorkspaceAuthGuard locale={locale}>
      <div className="min-h-screen bg-[color:var(--v0-bg)] px-4 py-10 text-[color:var(--v0-text)] md:px-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
          <section className="rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-6 shadow-[var(--v0-shadow)] md:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--v0-text-3)]">Account</p>
                <h1 className="text-4xl font-semibold tracking-[-0.05em]">{copy.title}</h1>
                <p className="text-base leading-8 text-[color:var(--v0-text-2)]">{copy.description}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={localizePath(locale, "/workspace")} className="v0-btn v0-btn-primary">
                  {copy.openWorkspace}
                </Link>
                <Link href={localizePath(locale, "/pricing")} className="v0-btn v0-btn-secondary">
                  {copy.buyCredits}
                </Link>
              </div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            <article className="rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-5 shadow-[var(--v0-shadow)]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[color:var(--v0-text-2)]">{copy.credits}</p>
                <Coins className="h-4 w-4 text-[color:var(--v0-text-3)]" />
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-[-0.04em]">{user?.credits ?? 0}</p>
            </article>

            <article className="rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-5 shadow-[var(--v0-shadow)]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[color:var(--v0-text-2)]">{copy.plan}</p>
                <Sparkles className="h-4 w-4 text-[color:var(--v0-text-3)]" />
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-[-0.04em] capitalize">{user?.plan ?? "free"}</p>
            </article>

            <article className="rounded-[28px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-5 shadow-[var(--v0-shadow)]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[color:var(--v0-text-2)]">{copy.history}</p>
                <History className="h-4 w-4 text-[color:var(--v0-text-3)]" />
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-[-0.04em]">{total}</p>
            </article>
          </section>

          <section className="rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-6 shadow-[var(--v0-shadow)] md:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-[-0.04em]">{copy.recentRuns}</h2>
                <p className="mt-2 text-sm text-[color:var(--v0-text-2)]">{copy.description}</p>
              </div>
            </div>

            {loading ? <p className="mt-6 text-sm text-[color:var(--v0-text-2)]">{copy.loading}</p> : null}
            {error ? <p className="mt-6 text-sm text-rose-500">{error}</p> : null}
            {!loading && !error && items.length === 0 ? <p className="mt-6 text-sm text-[color:var(--v0-text-2)]">{copy.empty}</p> : null}

            {!loading && !error && items.length > 0 ? (
              <div className="mt-6 grid gap-3">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="grid gap-4 rounded-[24px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] p-4 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,0.6fr))]"
                  >
                    <div>
                      <p className="text-base font-semibold capitalize tracking-[-0.02em]">{formatHistoryLabel(item)}</p>
                      <p className="mt-2 text-sm text-[color:var(--v0-text-2)]">{formatDate(item.created_at, locale)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{copy.status}</p>
                      <p className="mt-2 text-sm font-medium capitalize">{item.status}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{copy.latency}</p>
                      <div className="mt-2 inline-flex items-center gap-2 text-sm font-medium">
                        <Clock3 className="h-4 w-4 text-[color:var(--v0-text-3)]" />
                        <span>{item.latency_ms} ms</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--v0-text-3)]">{copy.credits}</p>
                      <p className="mt-2 text-sm font-medium">{formatCost(item.cost, locale)}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </WorkspaceAuthGuard>
  );
}
