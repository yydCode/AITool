"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Menu, Sparkles, UserRound, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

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
import { WorkspaceSidebar, WorkspaceToolSwitchList, type WorkspaceSidebarAction } from "./workspace-navigation";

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
    currentToolLabel: string;
    switcherLabel: string;
    openSwitcherLabel: string;
    closeSwitcherLabel: string;
    loadingLabel: string;
    emptyLabel: string;
    browseToolsLabel: string;
    loginLabel: string;
    registerLabel: string;
    creditsLabel: string;
    sidebarBrandTitle: string;
    sidebarBrandSubtitle: string;
    sidebarLibraryLabel: string;
    sidebarAccountLabel: string;
  }
> = {
  en: {
    workspaceTitle: "AI Studio",
    workspaceDescription: "Professional image workspace",
    currentToolLabel: "Tool",
    switcherLabel: "Tools",
    openSwitcherLabel: "Open tool switcher",
    closeSwitcherLabel: "Close tool switcher",
    loadingLabel: "Loading tool configuration...",
    emptyLabel: "No public image tools are available right now.",
    browseToolsLabel: "Back to tool library",
    loginLabel: "Log in",
    registerLabel: "Create account",
    creditsLabel: "Credits",
    sidebarBrandTitle: "AITOOL Studio",
    sidebarBrandSubtitle: "Unified image workspace",
    sidebarLibraryLabel: "Tool library",
    sidebarAccountLabel: "Account",
  },
  "zh-CN": {
    workspaceTitle: "AI Studio",
    workspaceDescription: "专业图片工作台",
    currentToolLabel: "当前工具",
    switcherLabel: "工具",
    openSwitcherLabel: "打开工具切换",
    closeSwitcherLabel: "关闭工具切换",
    loadingLabel: "正在加载工具配置...",
    emptyLabel: "当前没有可用的公开图片工具。",
    browseToolsLabel: "返回工具库",
    loginLabel: "登录",
    registerLabel: "注册",
    creditsLabel: "额度",
    sidebarBrandTitle: "AITOOL Studio",
    sidebarBrandSubtitle: "统一图片工作台",
    sidebarLibraryLabel: "工具库",
    sidebarAccountLabel: "账号",
  },
  fr: {
    workspaceTitle: "AI Studio",
    workspaceDescription: "Workspace image professionnel",
    currentToolLabel: "Outil",
    switcherLabel: "Outils",
    openSwitcherLabel: "Ouvrir le sélecteur d’outils",
    closeSwitcherLabel: "Fermer le sélecteur d’outils",
    loadingLabel: "Chargement de la configuration de l’outil...",
    emptyLabel: "Aucun outil image public n’est disponible actuellement.",
    browseToolsLabel: "Retour au catalogue",
    loginLabel: "Connexion",
    registerLabel: "Créer un compte",
    creditsLabel: "Crédits",
    sidebarBrandTitle: "AITOOL Studio",
    sidebarBrandSubtitle: "Workspace image unifié",
    sidebarLibraryLabel: "Catalogue",
    sidebarAccountLabel: "Compte",
  },
  es: {
    workspaceTitle: "AI Studio",
    workspaceDescription: "Workspace profesional de imagen",
    currentToolLabel: "Herramienta",
    switcherLabel: "Herramientas",
    openSwitcherLabel: "Abrir selector de herramientas",
    closeSwitcherLabel: "Cerrar selector de herramientas",
    loadingLabel: "Cargando configuración de la herramienta...",
    emptyLabel: "No hay herramientas públicas de imagen disponibles ahora.",
    browseToolsLabel: "Volver al catálogo",
    loginLabel: "Iniciar sesión",
    registerLabel: "Crear cuenta",
    creditsLabel: "Créditos",
    sidebarBrandTitle: "AITOOL Studio",
    sidebarBrandSubtitle: "Workspace unificado de imagen",
    sidebarLibraryLabel: "Catálogo",
    sidebarAccountLabel: "Cuenta",
  },
};

/**
 * 统一工作台页面只负责三件事：
 * 1. 依据 query 参数与目录数据决定当前工具；
 * 2. 维护跨工具共享的输入与执行会话；
 * 3. 提供 Figma Make 风格的顶栏 + 左轨 + 主工作区壳层。
 */
export function UnifiedWorkspacePageView({ locale, tools, initialToolSlug = null }: UnifiedWorkspacePageViewProps) {
  const copy = localeCopy[locale];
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
    return resolveWorkspaceToolSelection({
      requestedSlug: searchParams.get("tool"),
      initialToolSlug,
      availableSlugs: availableToolSlugs,
    });
  }, [availableToolSlugs, initialToolSlug, searchParams]);

  const { state, setSelectedSlug, setSharedInputAsset, resolveToolSession, updateToolSession } = useUnifiedWorkspaceState({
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
    if (!state.selectedSlug || toolDetailBySlug[state.selectedSlug]) {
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

  const sidebarActions = useMemo<WorkspaceSidebarAction[]>(
    () => [
      {
        id: "library",
        href: localizePath(locale, "/tools"),
        label: copy.sidebarLibraryLabel,
        icon: "library",
      },
      {
        id: "account",
        href: resolvedUser ? localizePath(locale, "/workspace") : localizePath(locale, "/login"),
        label: copy.sidebarAccountLabel,
        icon: "account",
      },
    ],
    [copy.sidebarAccountLabel, copy.sidebarLibraryLabel, locale, resolvedUser],
  );

  const currentToolTitle = selectedToolCopy?.title ?? selectedToolSummary?.name ?? copy.workspaceDescription;
  const currentToolDescription = selectedToolCopy?.description ?? selectedToolSummary?.description ?? copy.workspaceDescription;

  return (
    <section className="flex h-[100svh] w-full flex-col overflow-hidden bg-[#0d0d0d]">
      <header
        data-testid="workspace-app-bar"
        className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-[#17181c] px-4 md:px-5"
      >
        <div className="flex min-w-0 items-center gap-3 md:gap-6">
          <button
            type="button"
            onClick={() => setMobileToolDrawerOpen(true)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-200 transition-colors hover:bg-white/10 xl:hidden"
            aria-label={copy.openSwitcherLabel}
          >
            <Menu className="h-4.5 w-4.5" />
          </button>

          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2 text-sm text-zinc-400">
              <h1 className="text-sm font-medium text-zinc-200">{copy.workspaceTitle}</h1>
              <span className="hidden text-zinc-600 md:inline">/</span>
              <span className="hidden truncate md:inline">{currentToolTitle}</span>
            </div>
            <p className="hidden max-w-[520px] truncate text-xs text-zinc-500 md:block">{currentToolDescription}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <Link
            href={localizePath(locale, "/tools")}
            className="hidden items-center gap-2 rounded-lg border border-white/10 bg-transparent px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-white/5 hover:text-white md:inline-flex"
          >
            <ArrowLeft className="h-4 w-4" />
            {copy.browseToolsLabel}
          </Link>

          {resolvedUser ? (
            <>
              <span className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span className="hidden text-zinc-400 sm:inline">{copy.creditsLabel}</span>
                <strong>{resolvedUser.credits}</strong>
              </span>
              <span className="inline-flex max-w-[180px] items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-300">
                <UserRound className="h-4 w-4 shrink-0 text-zinc-500" />
                <span className="truncate">{resolvedUser.name || resolvedUser.email}</span>
              </span>
            </>
          ) : (
            <>
              <Link
                href={localizePath(locale, "/login")}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
              >
                {copy.loginLabel}
              </Link>
              <Link
                href={localizePath(locale, "/register")}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs text-white transition-colors hover:bg-blue-500"
              >
                {copy.registerLabel}
              </Link>
            </>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <WorkspaceSidebar
          brandTitle={copy.sidebarBrandTitle}
          brandSubtitle={copy.sidebarBrandSubtitle}
          switcherLabel={copy.switcherLabel}
          tools={toolSwitchItems}
          actions={sidebarActions}
          onSelectTool={changeTool}
        />

        <main data-testid="unified-workspace-main" className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0d0d0d]">
          {availableTools.length === 0 ? (
            <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-zinc-400">{copy.emptyLabel}</div>
          ) : selectedTool ? (
            <ToolExecutionPanel
              key={selectedTool.slug}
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
                <p className="text-xs text-zinc-500">{copy.currentToolLabel}: {currentToolTitle}</p>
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
    </section>
  );
}

export function buildToolToWorkspaceHref(locale: Locale, slug: string): string {
  return buildWorkspaceToolHref(locale, slug);
}
