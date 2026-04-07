"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Menu, Search, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { getLocaleMessages } from "@/config/marketing";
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

import { ToolExecutionPanel } from "./tool-execution-panel";

interface UnifiedWorkspacePageViewProps {
  locale: Locale;
  tools: ToolSummary[];
  initialToolSlug?: string | null;
}

const localeCopy: Record<
  Locale,
  {
    workspaceTitle: string;
    workspaceDescription: string;
    switcherLabel: string;
    openSwitcherLabel: string;
    closeSwitcherLabel: string;
    loadingLabel: string;
    emptyLabel: string;
    openToolDetailLabel: string;
    browseToolsLabel: string;
    loginLabel: string;
    registerLabel: string;
    creditsLabel: string;
  }
> = {
  en: {
    workspaceTitle: "Image Workspace",
    workspaceDescription: "Run professional image workflows in one independent control surface.",
    switcherLabel: "Tool switcher",
    openSwitcherLabel: "Open tool switcher",
    closeSwitcherLabel: "Close tool switcher",
    loadingLabel: "Loading tool configuration...",
    emptyLabel: "No public image tools are available right now.",
    openToolDetailLabel: "Open tool detail page",
    browseToolsLabel: "Back to tool library",
    loginLabel: "Log in",
    registerLabel: "Create account",
    creditsLabel: "credits",
  },
  "zh-CN": {
    workspaceTitle: "图片工作台",
    workspaceDescription: "在独立专业控制台中完成图片处理全流程执行。",
    switcherLabel: "工具切换",
    openSwitcherLabel: "打开工具切换",
    closeSwitcherLabel: "关闭工具切换",
    loadingLabel: "正在加载工具配置...",
    emptyLabel: "当前没有可用的公开图片工具。",
    openToolDetailLabel: "查看工具详情页",
    browseToolsLabel: "返回工具浏览页",
    loginLabel: "登录",
    registerLabel: "注册",
    creditsLabel: "额度",
  },
  fr: {
    workspaceTitle: "Workspace image",
    workspaceDescription: "Exécutez des workflows image professionnels dans un espace de contrôle indépendant.",
    switcherLabel: "Sélecteur d’outils",
    openSwitcherLabel: "Ouvrir le sélecteur d’outils",
    closeSwitcherLabel: "Fermer le sélecteur d’outils",
    loadingLabel: "Chargement de la configuration de l’outil...",
    emptyLabel: "Aucun outil image public n’est disponible actuellement.",
    openToolDetailLabel: "Ouvrir la page de détail de l’outil",
    browseToolsLabel: "Retour au catalogue des outils",
    loginLabel: "Connexion",
    registerLabel: "Créer un compte",
    creditsLabel: "crédits",
  },
  es: {
    workspaceTitle: "Workspace de imagen",
    workspaceDescription: "Ejecuta flujos profesionales de imagen en una consola independiente.",
    switcherLabel: "Selector de herramientas",
    openSwitcherLabel: "Abrir selector de herramientas",
    closeSwitcherLabel: "Cerrar selector de herramientas",
    loadingLabel: "Cargando configuración de la herramienta...",
    emptyLabel: "No hay herramientas públicas de imagen disponibles ahora.",
    openToolDetailLabel: "Abrir detalle de la herramienta",
    browseToolsLabel: "Volver al catálogo de herramientas",
    loginLabel: "Iniciar sesión",
    registerLabel: "Crear cuenta",
    creditsLabel: "créditos",
  },
};

export function UnifiedWorkspacePageView({ locale, tools, initialToolSlug = null }: UnifiedWorkspacePageViewProps) {
  const copy = localeCopy[locale];
  const messages = getLocaleMessages(locale);
  const auth = useOptionalAuth();
  const resolvedUser = auth && !auth.loading ? auth.user : null;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileToolDrawerOpen, setMobileToolDrawerOpen] = useState(false);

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
    /**
     * 独立工作台默认选中策略：
     * - query 参数优先；
     * - 非法 slug 自动回退；
     * - 回退目标固定为首个可用图片工具。
     */
    return resolveWorkspaceToolSelection({
      requestedSlug: searchParams.get("tool"),
      initialToolSlug,
      availableSlugs: availableToolSlugs,
    });
  }, [availableToolSlugs, initialToolSlug, searchParams]);

  const {
    state,
    setSelectedSlug,
    setSharedInputAsset,
    resolveToolSession,
    updateToolSession,
  } = useUnifiedWorkspaceState({
    initialSelectedSlug: resolvedInitialSlug,
  });

  const [toolDetailBySlug, setToolDetailBySlug] = useState<Record<string, ToolDetail>>({});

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
    if (!state.selectedSlug) {
      return;
    }

    if (toolDetailBySlug[state.selectedSlug]) {
      return;
    }

    let cancelled = false;

    void fetchToolDetailOrNull(state.selectedSlug, locale).then((detail) => {
      if (cancelled || !detail) {
        return;
      }

      setToolDetailBySlug((previous) => ({
        ...previous,
        [state.selectedSlug]: detail,
      }));
    });

    return () => {
      cancelled = true;
    };
  }, [locale, state.selectedSlug, toolDetailBySlug]);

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

  const renderToolSwitchList = () => (
    <nav aria-label={copy.switcherLabel} data-testid="workspace-tool-nav" className="grid gap-2.5">
      {availableTools.map((tool) => {
        const toolCopy = getV0ToolCopy(locale, tool.slug);
        const isActive = tool.slug === selectedToolSlug;
        return (
          <button
            key={tool.slug}
            type="button"
            data-tool-slug={tool.slug}
            data-active={isActive ? "true" : "false"}
            onClick={() => changeTool(tool.slug)}
            className={[
              "group w-full rounded-[22px] border px-5 py-4 text-left transition-all duration-200",
              isActive
                ? "border-[color:var(--v0-border-strong)] bg-gradient-to-br from-[color:var(--v0-panel)] to-[color:var(--v0-panel-muted)] shadow-md scale-[1.02]"
                : "border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] hover:border-[color:var(--v0-border-strong)] hover:bg-[color:var(--v0-panel)] hover:shadow-sm hover:scale-[1.01]",
            ].join(" ")}
          >
            <div className="flex items-center justify-between gap-3">
              <p className={["text-sm font-bold transition-colors", isActive ? "text-[color:var(--v0-text)]" : "text-[color:var(--v0-text-2)] group-hover:text-[color:var(--v0-text)]"].join(" ")}>
                {toolCopy?.title ?? tool.name}
              </p>
              <span className={[
                "rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] transition-colors",
                isActive
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                  : "border-[color:var(--v0-border)] text-[color:var(--v0-text-3)]"
              ].join(" ")}>
                {tool.is_active ? messages.common.activeLabel : messages.common.inactiveLabel}
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-6 text-[color:var(--v0-text-3)] group-hover:text-[color:var(--v0-text-2)]">
              {toolCopy?.description ?? tool.description}
            </p>
          </button>
        );
      })}
    </nav>
  );

  return (
    <section className="mx-auto w-full max-w-[1520px] px-4 pb-12 pt-4 md:px-6 lg:px-8">
      <header
        data-testid="workspace-app-bar"
        className="workspace-app-bar sticky top-3 z-40 rounded-[24px] border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-strong)]/98 px-5 py-4 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.3)] backdrop-blur-3xl transition-all duration-200 hover:shadow-[0_12px_48px_-12px_rgba(0,0,0,0.4)] md:px-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href={localizePath(locale, "/tools")}
              className="v0-btn v0-btn-secondary min-h-0 px-4 py-2.5 text-xs font-medium transition-all hover:scale-105"
            >
              <ArrowLeft className="h-4 w-4" />
              {copy.browseToolsLabel}
            </Link>
            <div className="min-w-0 border-l border-[color:var(--v0-border)] pl-4">
              <h1 className="text-base font-bold tracking-[-0.02em] text-[color:var(--v0-text)]">{copy.workspaceTitle}</h1>
              <p className="truncate text-xs text-[color:var(--v0-text-3)]">{selectedToolCopy?.title ?? copy.workspaceDescription}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {resolvedUser ? (
              <>
                <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--v0-border-strong)] bg-gradient-to-br from-cyan-500/10 to-blue-500/10 px-4 py-2 text-xs font-medium text-[color:var(--v0-text)] shadow-sm">
                  <Sparkles className="h-4 w-4 text-cyan-400 animate-pulse" />
                  {copy.creditsLabel}
                  <strong className="font-bold text-cyan-300">{resolvedUser.credits}</strong>
                </span>
                <span className="max-w-[180px] truncate rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-2 text-xs font-medium text-[color:var(--v0-text-2)]">
                  {resolvedUser.name || resolvedUser.email}
                </span>
              </>
            ) : (
              <>
                <Link href={localizePath(locale, "/login")} className="v0-btn v0-btn-ghost min-h-0 px-4 py-2.5 text-xs font-medium">
                  {copy.loginLabel}
                </Link>
                <Link href={localizePath(locale, "/register")} className="v0-btn v0-btn-primary min-h-0 px-4 py-2.5 text-xs font-medium">
                  {copy.registerLabel}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {availableTools.length === 0 ? (
        <div className="mt-6 rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-12 text-center text-base leading-8 text-[color:var(--v0-text-2)] shadow-lg">
          {copy.emptyLabel}
        </div>
      ) : (
        <div className="mt-6 grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)] xl:items-start">
          <aside className="hidden rounded-[32px] border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-strong)] p-5 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.2)] backdrop-blur-xl xl:block">
            <div className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-[color:var(--v0-border)] bg-[color:var(--v0-panel-muted)] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--v0-text-2)]">
              <Search className="h-4 w-4" />
              {copy.switcherLabel}
            </div>
            {renderToolSwitchList()}
          </aside>

          <div data-testid="unified-workspace-main" className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-[24px] border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-strong)] px-5 py-4 shadow-sm xl:hidden">
              <button
                type="button"
                onClick={() => setMobileToolDrawerOpen(true)}
                className="v0-btn v0-btn-secondary min-h-0 px-5 py-2.5 text-xs font-medium"
                aria-label={copy.openSwitcherLabel}
              >
                <Menu className="h-4 w-4" />
                {copy.switcherLabel}
              </button>
              <p className="text-sm font-bold text-[color:var(--v0-text)]">{selectedToolCopy?.title ?? selectedToolSummary?.name}</p>
            </div>

            {selectedTool ? (
              <ToolExecutionPanel
                key={selectedTool.slug}
                locale={locale}
                tool={selectedTool}
                categoryValue={selectedToolCopy?.eyebrow ?? selectedTool.category}
                inputAsset={state.sharedInputAsset}
                onInputAssetChange={(asset: ToolAssetInput | null) => setSharedInputAsset(asset)}
                prompt={sessionState?.prompt ?? ""}
                onPromptChange={handlePromptChange}
                optionValue={sessionState?.optionValue ?? selectedWorkspaceCopy?.option?.defaultValue ?? ""}
                onOptionChange={handleOptionChange}
                magicEraserMask={sessionState?.magicEraserMask}
                onMaskChange={handleMaskChange}
                initialExecutionState={sessionState?.executionState ?? null}
                onExecutionStateChange={handleExecutionStateChange}
              />
            ) : (
              <div className="rounded-[32px] border border-[color:var(--v0-border)] bg-[color:var(--v0-panel)] p-12 text-center text-sm text-[color:var(--v0-text-2)]">
                {isLoadingSelectedTool ? (
                  <div className="flex flex-col items-center gap-4">
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-[color:var(--v0-border)] border-t-cyan-400"></div>
                    <p>{copy.loadingLabel}</p>
                  </div>
                ) : (
                  copy.emptyLabel
                )}
              </div>
            )}

            {selectedToolSlug ? (
              <div className="flex justify-end">
                <Link
                  href={localizePath(locale, `/tools/${selectedToolSlug}`)}
                  className="v0-btn v0-btn-secondary text-sm font-medium transition-all hover:scale-105"
                >
                  {copy.openToolDetailLabel}
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {mobileToolDrawerOpen ? (
        <div className="fixed inset-0 z-[70] bg-black/80 p-4 backdrop-blur-sm xl:hidden" onClick={() => setMobileToolDrawerOpen(false)}>
          <div className="mx-auto w-full max-w-md animate-in slide-in-from-bottom-4 duration-300 rounded-[32px] border border-[color:var(--v0-border-strong)] bg-[color:var(--v0-panel-strong)] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-base font-bold text-[color:var(--v0-text)]">{copy.switcherLabel}</p>
              <button
                type="button"
                onClick={() => setMobileToolDrawerOpen(false)}
                className="v0-btn v0-btn-ghost min-h-0 px-3 py-2 text-xs transition-all hover:scale-110"
                aria-label={copy.closeSwitcherLabel}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderToolSwitchList()}
          </div>
        </div>
      ) : null}
    </section>
  );
}

/**
 * 保留此 helper，统一给其它组件复用“工具详情页导流到独立工作台”的链接规则。
 */
export function buildToolToWorkspaceHref(locale: Locale, slug: string): string {
  return buildWorkspaceToolHref(locale, slug);
}
