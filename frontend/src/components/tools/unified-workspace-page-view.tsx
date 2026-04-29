"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, Coins, Crown, Gift, Menu, Sparkles, UserRound, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getV0ToolCopy } from "@/config/v0-content";
import { useOptionalAuth } from "@/hooks/use-auth";
import { useUnifiedWorkspaceState } from "@/hooks/use-unified-workspace-state";
import type { ToolExecutionSnapshot } from "@/hooks/use-tool-execution";
import { localizePath } from "@/lib/i18n";
import { getToolWorkspaceCopy } from "@/lib/tool-workspace";
import { buildWorkspaceToolHref } from "@/lib/workspace-routing";
import { resolveWorkspaceToolSelection } from "@/lib/workspace-tool-selection";
import { fetchToolDetailOrNull } from "@/services/tools";
import type { ToolAssetInput, ToolDetail, ToolSummary } from "@/types/contracts";
import type { MagicEraserMaskDefinition } from "@/types/magic-eraser-mask";
import type { Locale } from "@/types/marketing";
import type { BackgroundRemoverOptions } from "@/types/workspace";

import { getWorkspaceCopy } from "./workspace-copy";
import { ToolExecutionPanel } from "./tool-execution-panel";
import { WorkspaceSidebar, WorkspaceToolSwitchList, type WorkspaceSidebarAction } from "./workspace-navigation";

interface UnifiedWorkspacePageViewProps {
  locale: Locale;
  tools: ToolSummary[];
  initialToolSlug?: string | null;
  initialToolDetailBySlug?: Record<string, ToolDetail>;
}

const workspaceChromeLocaleCopy: Record<
  Locale,
  {
    membershipLabel: string;
    promoLabel: string;
    giftLabel: string;
    tipsTitle: string;
    tipsDescription: string;
    tipsActionLabel: string;
    tipsFooter: string;
    tipEntries: Array<{ title: string; description: string; icon: string }>;
  }
> = {
  en: {
    membershipLabel: "Pro Plan",
    promoLabel: "Top-up offer",
    giftLabel: "Rewards",
    tipsTitle: "Workspace guide",
    tipsDescription: "This workspace follows the Figma flow: choose a tool in the rail, configure the right panel, then review the result in the center stage.",
    tipsActionLabel: "Start editing",
    tipsFooter: "The current page uses the real tool execution flow rather than demo data.",
    tipEntries: [
      { icon: "✂️", title: "Background Remover", description: "Auto cutout with edge and export controls." },
      { icon: "🔍", title: "Image Upscaler", description: "2x or 4x enhancement with center-stage review." },
      { icon: "🧹", title: "Magic Eraser", description: "Mask a local region and repair it with AI." },
      { icon: "🖼️", title: "Change Background", description: "Restage the subject with prompt and style guidance." },
    ],
  },
  "zh-CN": {
    membershipLabel: "超级会员",
    promoLabel: "首充优惠",
    giftLabel: "福利",
    tipsTitle: "工作台提示",
    tipsDescription: "当前工作台按 Figma 原型的操作路径组织：左侧切工具，右侧调参数，中间看结果。",
    tipsActionLabel: "开始使用",
    tipsFooter: "当前页面接的是真实工具执行链路，不再是原型里的模拟数据。",
    tipEntries: [
      { icon: "✂️", title: "背景移除", description: "主体抠图、边缘处理和导出控制集中在一个流程里。" },
      { icon: "🔍", title: "图像放大", description: "先选倍率，再在中间舞台复核清晰度。" },
      { icon: "🧹", title: "魔法橡皮擦", description: "先做局部选区，再执行 AI 修补。" },
      { icon: "🖼️", title: "换背景", description: "围绕主体、风格和提示词完成场景重设。" },
    ],
  },
  fr: {
    membershipLabel: "Plan Pro",
    promoLabel: "Offre de recharge",
    giftLabel: "Avantages",
    tipsTitle: "Guide du workspace",
    tipsDescription: "Le workspace suit le flux Figma : choisissez un outil dans le rail, réglez le panneau droit puis vérifiez le résultat au centre.",
    tipsActionLabel: "Commencer",
    tipsFooter: "Cette page utilise le flux d’exécution réel, pas des données de démonstration.",
    tipEntries: [
      { icon: "✂️", title: "Détourage", description: "Découpe automatique avec contrôle des bords et export." },
      { icon: "🔍", title: "Upscaler", description: "Amélioration 2x ou 4x avec revue au centre." },
      { icon: "🧹", title: "Magic Eraser", description: "Masquez une zone locale puis laissez l’IA la réparer." },
      { icon: "🖼️", title: "Changer le fond", description: "Restage du sujet avec style et prompt." },
    ],
  },
  es: {
    membershipLabel: "Plan Pro",
    promoLabel: "Oferta de recarga",
    giftLabel: "Beneficios",
    tipsTitle: "Guía del workspace",
    tipsDescription: "El workspace sigue el flujo de Figma: elige una herramienta en la barra lateral, ajusta el panel derecho y revisa el resultado en el escenario central.",
    tipsActionLabel: "Empezar",
    tipsFooter: "Esta página usa el flujo real de ejecución, no datos simulados.",
    tipEntries: [
      { icon: "✂️", title: "Quitar fondo", description: "Recorte automático con control de bordes y exportación." },
      { icon: "🔍", title: "Upscaler", description: "Mejora 2x o 4x con revisión central." },
      { icon: "🧹", title: "Magic Eraser", description: "Marca una zona local y deja que la IA la repare." },
      { icon: "🖼️", title: "Cambiar fondo", description: "Reescenifica el sujeto con estilo y prompt." },
    ],
  },
};

/**
 * 统一工作台页面容器。
 *
 * 约束:
 * 1. 只在客户端维护“当前工具 + 跨工具共享上传 + 各工具会话状态”；
 * 2. URL `?tool=` 永远和当前选中工具双向同步；
 * 3. 桌面端采用“顶部条 + 左窄轨 + 中央舞台 + 右参数栏”的固定壳层。
 */
export function UnifiedWorkspacePageView({
  locale,
  tools,
  initialToolSlug = null,
  initialToolDetailBySlug = {},
}: UnifiedWorkspacePageViewProps) {
  const copy = getWorkspaceCopy(locale).shell;
  const chromeCopy = workspaceChromeLocaleCopy[locale];
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileToolDrawerOpen, setMobileToolDrawerOpen] = useState(false);
  const [tipsVisible, setTipsVisible] = useState(true);

  const availableTools = useMemo(
    () =>
      tools
        .filter((tool) => tool.mode === "image")
        .sort((left, right) => left.sort_order - right.sort_order),
    [tools],
  );

  const availableToolSlugs = useMemo(() => availableTools.map((tool) => tool.slug), [availableTools]);
  const toolSlugSet = useMemo(() => new Set(availableToolSlugs), [availableToolSlugs]);
  const { resolvedSlug: resolvedInitialSlug, normalizedRequestedSlug: queryToolSlug } = useMemo(() => {
    return resolveWorkspaceToolSelection({
      requestedSlug: searchParams.get("tool"),
      initialToolSlug,
      availableSlugs: availableToolSlugs,
    });
  }, [availableToolSlugs, initialToolSlug, searchParams]);

  const { state, setSelectedSlug, setSharedInputAsset, resolveToolSession, updateToolSession } = useUnifiedWorkspaceState({
    initialSelectedSlug: resolvedInitialSlug,
  });

  const [toolDetailBySlug, setToolDetailBySlug] = useState<Record<string, ToolDetail>>(initialToolDetailBySlug);
  const requestedToolDetailsRef = useRef<Set<string>>(new Set(Object.keys(initialToolDetailBySlug)));

  /**
   * 工具详情采用“首屏预取 + 客户端补齐”的双层策略：
   * - 首屏尽量带齐详情，避免切换工具时进入空白加载态；
   * - 客户端只对缺失 slug 请求一次，防止重复请求导致的视图抖动。
   */
  useEffect(() => {
    if (!resolvedInitialSlug) {
      return;
    }

    if (state.selectedSlug !== resolvedInitialSlug) {
      setSelectedSlug(resolvedInitialSlug);
    }
  }, [resolvedInitialSlug, setSelectedSlug, state.selectedSlug]);

  useEffect(() => {
    if (state.selectedSlug && queryToolSlug === state.selectedSlug) {
      return;
    }

    if (!state.selectedSlug) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("tool", state.selectedSlug);
    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
  }, [pathname, queryToolSlug, router, searchParams, state.selectedSlug]);

  useEffect(() => {
    const pendingSlugs = availableToolSlugs.filter((slug) => {
      if (toolDetailBySlug[slug]) {
        return false;
      }
      if (requestedToolDetailsRef.current.has(slug)) {
        return false;
      }
      return true;
    });

    if (pendingSlugs.length === 0) {
      return;
    }

    pendingSlugs.forEach((slug) => requestedToolDetailsRef.current.add(slug));

    let cancelled = false;
    void Promise.all(
      pendingSlugs.map(async (slug) => ({
        slug,
        detail: await fetchToolDetailOrNull(slug, locale),
      })),
    ).then((results) => {
      if (cancelled) {
        return;
      }

      setToolDetailBySlug((previous) => {
        let changed = false;
        const next = { ...previous };
        results.forEach(({ slug, detail }) => {
          if (!detail || next[slug]) {
            return;
          }
          next[slug] = detail;
          changed = true;
        });
        return changed ? next : previous;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [availableToolSlugs, locale, toolDetailBySlug]);

  const selectedToolSummary = availableTools.find((tool) => tool.slug === state.selectedSlug) ?? availableTools[0] ?? null;
  const selectedToolSlug = selectedToolSummary?.slug ?? "";
  const selectedTool = selectedToolSlug ? toolDetailBySlug[selectedToolSlug] ?? null : null;
  const isLoadingSelectedTool = Boolean(selectedToolSlug) && !selectedTool;
  const selectedToolCopy = selectedToolSlug ? getV0ToolCopy(locale, selectedToolSlug) : null;
  const selectedWorkspaceCopy = selectedToolSlug ? getToolWorkspaceCopy(locale, selectedToolSlug) : null;
  const selectedDefaultOptionValue = selectedWorkspaceCopy?.option?.defaultValue ?? "";
  const sessionState = selectedToolSlug
    ? resolveToolSession({
        slug: selectedToolSlug,
        defaultOptionValue: selectedDefaultOptionValue,
      })
    : null;

  const changeTool = useCallback(
    (slug: string) => {
      if (!toolSlugSet.has(slug)) {
        return;
      }

      setSelectedSlug(slug);
      setMobileToolDrawerOpen(false);
    },
    [setSelectedSlug, toolSlugSet],
  );

  const handlePromptChange = useCallback(
    (value: string) => {
      if (!selectedToolSlug) {
        return;
      }

      updateToolSession(
        selectedToolSlug,
        (previous) => ({
          ...previous,
          prompt: value,
        }),
        selectedDefaultOptionValue,
      );
    },
    [selectedDefaultOptionValue, selectedToolSlug, updateToolSession],
  );

  const handleOptionChange = useCallback(
    (value: string) => {
      if (!selectedToolSlug) {
        return;
      }

      updateToolSession(
        selectedToolSlug,
        (previous) => ({
          ...previous,
          optionValue: value,
        }),
        selectedDefaultOptionValue,
      );
    },
    [selectedDefaultOptionValue, selectedToolSlug, updateToolSession],
  );

  const handleBackgroundOptionsChange = useCallback(
    (value: BackgroundRemoverOptions) => {
      if (!selectedToolSlug) {
        return;
      }

      updateToolSession(
        selectedToolSlug,
        (previous) => ({
          ...previous,
          backgroundRemoverOptions: value,
        }),
        selectedDefaultOptionValue,
      );
    },
    [selectedDefaultOptionValue, selectedToolSlug, updateToolSession],
  );

  const handleMaskChange = useCallback(
    (mask: MagicEraserMaskDefinition) => {
      if (!selectedToolSlug) {
        return;
      }

      updateToolSession(
        selectedToolSlug,
        (previous) => ({
          ...previous,
          magicEraserMask: mask,
        }),
        selectedDefaultOptionValue,
      );
    },
    [selectedDefaultOptionValue, selectedToolSlug, updateToolSession],
  );

  const handleExecutionStateChange = useCallback(
    (executionState: ToolExecutionSnapshot) => {
      if (!selectedToolSlug) {
        return;
      }

      updateToolSession(
        selectedToolSlug,
        (previous) => ({
          ...previous,
          executionState,
        }),
        selectedDefaultOptionValue,
      );
    },
    [selectedDefaultOptionValue, selectedToolSlug, updateToolSession],
  );

  const toolSwitchItems = useMemo(
    () =>
      availableTools.map((tool) => {
        const toolCopy = getV0ToolCopy(locale, tool.slug);

        return {
          slug: tool.slug,
          title: toolCopy?.title ?? tool.name,
          description: toolCopy?.description ?? tool.description,
          isActive: tool.slug === selectedToolSlug,
          isAvailable: tool.is_active,
        };
      }),
    [availableTools, locale, selectedToolSlug],
  );

  const profileHref = resolvedUser ? localizePath(locale, "/workspace") : localizePath(locale, "/login");
  const settingsHref = resolvedUser?.backoffice_enabled ? localizePath(locale, "/backoffice") : localizePath(locale, "/login");

  const topSidebarActions = useMemo<WorkspaceSidebarAction[]>(
    () => [
      {
        id: "home",
        href: localizePath(locale, "/tools"),
        label: copy.sidebarHomeLabel,
        icon: "home",
      },
    ],
    [copy.sidebarHomeLabel, locale],
  );

  const bottomSidebarActions = useMemo<WorkspaceSidebarAction[]>(
    () => [
      {
        id: "assets",
        href: localizePath(locale, "/workspace"),
        label: copy.sidebarAssetsLabel,
        icon: "assets",
      },
      {
        id: "settings",
        href: settingsHref,
        label: copy.sidebarSettingsLabel,
        icon: "settings",
      },
    ],
    [copy.sidebarAssetsLabel, copy.sidebarSettingsLabel, locale, settingsHref],
  );

  const currentToolTitle = selectedToolCopy?.title ?? selectedToolSummary?.name ?? copy.workspaceDescription;
  const currentToolDescription = selectedToolCopy?.description ?? selectedToolSummary?.description ?? copy.workspaceDescription;

  return (
    <section className="flex h-[100svh] w-full flex-col overflow-hidden bg-[#0d0d0d]">
      <header
        data-testid="workspace-app-bar"
        className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#1a1a1a] px-4 md:px-6"
      >
        <div className="flex min-w-0 items-center gap-3 md:gap-6">
          <button
            type="button"
            onClick={() => setMobileToolDrawerOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-200 transition-colors hover:bg-white/10 xl:hidden"
            aria-label={copy.openSwitcherLabel}
          >
            <Menu className="h-4.5 w-4.5" />
          </button>
          <h1 className="truncate text-sm font-medium text-zinc-400">{copy.appTitle}</h1>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <button
            type="button"
            className="hidden items-center gap-1.5 rounded-lg bg-gradient-to-r from-yellow-600 to-yellow-500 px-3 py-1.5 text-sm text-white transition-opacity hover:opacity-90 md:inline-flex"
          >
            <Crown className="h-4 w-4" />
            {chromeCopy.membershipLabel}
          </button>
          <div className="hidden items-center gap-3 rounded-lg bg-white/5 px-3 py-1.5 md:flex">
            <div className="flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-yellow-500" />
              <span className="text-sm text-white">{resolvedUser ? resolvedUser.credits : 0}</span>
            </div>
            <span className="text-xs text-zinc-500">{copy.workspaceDescription}</span>
          </div>
          <button
            type="button"
            className="hidden rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white transition-colors hover:bg-blue-500 md:inline-flex"
          >
            {chromeCopy.promoLabel}
          </button>
          <button
            type="button"
            aria-label={chromeCopy.giftLabel}
            title={chromeCopy.giftLabel}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            <Gift className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label={copy.notificationLabel}
            title={copy.notificationLabel}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
          </button>
          <Link
            href={profileHref}
            aria-label={copy.profileLabel}
            title={copy.profileLabel}
            className="inline-flex h-10 items-center gap-2 rounded-lg px-2 text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-white">
              <UserRound className="h-4 w-4" />
            </span>
            <span className="hidden max-w-[160px] truncate text-xs sm:inline">
              {resolvedUser ? resolvedUser.name || resolvedUser.email : copy.guestProfileLabel}
            </span>
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <WorkspaceSidebar
          brandTitle={copy.sidebarBrandTitle}
          brandSubtitle={copy.sidebarBrandSubtitle}
          switcherLabel={copy.switcherLabel}
          tools={toolSwitchItems}
          topActions={topSidebarActions}
          bottomActions={bottomSidebarActions}
          onSelectTool={changeTool}
        />

        <main data-testid="unified-workspace-main" className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0d0d0d]">
          {availableTools.length === 0 ? (
            <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-zinc-400">{copy.emptyLabel}</div>
          ) : selectedTool ? (
            <ToolExecutionPanel
              density="regular"
              locale={locale}
              tool={selectedTool}
              displayTitle={currentToolTitle}
              displayDescription={currentToolDescription}
              categoryValue={selectedToolCopy?.eyebrow ?? selectedTool.category}
              inputAsset={state.sharedInputAsset}
              onInputAssetChange={(asset: ToolAssetInput | null) => setSharedInputAsset(asset)}
              prompt={sessionState?.prompt ?? ""}
              onPromptChange={handlePromptChange}
              optionValue={sessionState?.optionValue ?? selectedWorkspaceCopy?.option?.defaultValue ?? ""}
              onOptionChange={handleOptionChange}
              backgroundRemoverOptions={sessionState?.backgroundRemoverOptions}
              onBackgroundRemoverOptionsChange={handleBackgroundOptionsChange}
              magicEraserMask={sessionState?.magicEraserMask}
              onMaskChange={handleMaskChange}
              initialExecutionState={sessionState?.executionState ?? null}
              onExecutionStateChange={handleExecutionStateChange}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-zinc-400">
              {isLoadingSelectedTool ? copy.loadingLabel : copy.emptyLabel}
            </div>
          )}
        </main>
      </div>

      {mobileToolDrawerOpen ? (
        <div className="fixed inset-0 z-[70] bg-black/70 xl:hidden" onClick={() => setMobileToolDrawerOpen(false)}>
          <div
            className="flex h-full w-[320px] max-w-[88vw] flex-col border-r border-white/10 bg-[#171717] p-4 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white">{copy.switcherLabel}</p>
                <p className="text-xs text-zinc-500">
                  {copy.currentToolLabel}: {currentToolTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileToolDrawerOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-200"
                aria-label={copy.closeSwitcherLabel}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <WorkspaceToolSwitchList switcherLabel={copy.switcherLabel} tools={toolSwitchItems} onSelectTool={changeTool} />
          </div>
        </div>
      ) : null}

      {tipsVisible ? (
        <div className="pointer-events-none fixed bottom-6 right-6 z-[60] hidden w-96 max-w-[calc(100vw-32px)] xl:block">
          <div className="pointer-events-auto overflow-hidden rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 shadow-2xl shadow-black/50">
            <div className="p-5 text-white">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <h2 className="text-sm font-semibold">{chromeCopy.tipsTitle}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTipsVisible(false)}
                  className="rounded p-1 transition-colors hover:bg-white/20"
                  aria-label={copy.closeSwitcherLabel}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-sm opacity-90">{chromeCopy.tipsDescription}</p>

              <div className="mt-4 space-y-2 border-t border-white/20 pt-3">
                {chromeCopy.tipEntries.map((entry) => (
                  <div key={entry.title} className="flex items-start gap-2">
                    <span className="text-yellow-300">{entry.icon}</span>
                    <div>
                      <div className="text-sm font-medium">{entry.title}</div>
                      <div className="text-xs opacity-75">{entry.description}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-white/20 pt-3">
                <p className="text-xs opacity-75">{chromeCopy.tipsFooter}</p>
              </div>

              <button
                type="button"
                onClick={() => setTipsVisible(false)}
                className="mt-4 w-full rounded-lg bg-white/20 py-2 text-sm font-medium transition-colors hover:bg-white/30"
              >
                {chromeCopy.tipsActionLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function buildToolToWorkspaceHref(locale: Locale, slug: string): string {
  return buildWorkspaceToolHref(locale, slug);
}
