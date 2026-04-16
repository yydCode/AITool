"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";

import { ControlPanel } from "./figma-workspace/ControlPanel";
import { Header } from "./figma-workspace/Header";
import { Sidebar } from "./figma-workspace/Sidebar";
import { Workspace } from "./figma-workspace/Workspace";
import { WelcomeTips } from "./figma-workspace/WelcomeTips";

type FigmaWorkspaceNav = "home" | "remove-bg" | "upscale" | "magic-eraser" | "change-bg" | "library" | "settings";

interface FigmaWorkspacePageViewProps {
  initialToolSlug?: string | null;
}

const NAV_BY_TOOL_SLUG: Record<string, FigmaWorkspaceNav> = {
  "background-remover": "remove-bg",
  "image-upscaler": "upscale",
  "magic-eraser": "magic-eraser",
  "change-background": "change-bg",
};

const TOOL_SLUG_BY_NAV: Partial<Record<FigmaWorkspaceNav, string>> = {
  "remove-bg": "background-remover",
  upscale: "image-upscaler",
  "magic-eraser": "magic-eraser",
  "change-bg": "change-background",
};

function normalizeInitialNav(initialToolSlug?: string | null): FigmaWorkspaceNav {
  if (!initialToolSlug) {
    return "home";
  }
  return NAV_BY_TOOL_SLUG[initialToolSlug] ?? "home";
}

/**
 * 该页面直接复用 Figma 导出的工作台结构，不绑定后端执行链路。
 * 仅保留 `?tool=` 与左侧工具切换的 URL 同步，便于外部链接继续定位到具体工具。
 */
export function FigmaWorkspacePageView({ initialToolSlug = null }: FigmaWorkspacePageViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toolParam = searchParams.get("tool");

  const selectedNav = useMemo(() => {
    if (toolParam) {
      return normalizeInitialNav(toolParam);
    }
    return normalizeInitialNav(initialToolSlug);
  }, [initialToolSlug, toolParam]);

  useEffect(() => {
    const normalizedToolSlug = TOOL_SLUG_BY_NAV[selectedNav] ?? null;
    const currentToolSlug = toolParam ?? null;
    if (normalizedToolSlug === currentToolSlug) {
      return;
    }
    const mappedToolSlug = TOOL_SLUG_BY_NAV[selectedNav];
    const nextParams = new URLSearchParams(searchParams.toString());
    if (mappedToolSlug) {
      nextParams.set("tool", mappedToolSlug);
    } else {
      nextParams.delete("tool");
    }

    const currentQuery = searchParams.toString();
    const nextQuery = nextParams.toString();
    if (currentQuery === nextQuery) {
      return;
    }
    const nextUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
    router.replace(nextUrl, { scroll: false });
  }, [pathname, router, searchParams, selectedNav, toolParam]);

  useEffect(() => {
    /**
     * 工作台需要固定深色控制台背景。
     * 这里在进入页面时临时锁定 dark 主题，并关闭 body 级噪点层；
     * 离开页面后恢复原始主题与变量，避免污染其他页面。
     */
    const html = document.documentElement;
    const previousTheme = html.getAttribute("data-theme");
    const previousGridOpacity = document.body.style.getPropertyValue("--v0-grid-opacity");
    const previousNoiseOpacity = document.body.style.getPropertyValue("--v0-noise-opacity");

    html.setAttribute("data-theme", "dark");
    document.body.classList.add("workspace-active");
    document.body.style.setProperty("--v0-grid-opacity", "0");
    document.body.style.setProperty("--v0-noise-opacity", "0");

    return () => {
      if (previousTheme) {
        html.setAttribute("data-theme", previousTheme);
      } else {
        html.removeAttribute("data-theme");
      }
      document.body.classList.remove("workspace-active");
      if (previousGridOpacity) {
        document.body.style.setProperty("--v0-grid-opacity", previousGridOpacity);
      } else {
        document.body.style.removeProperty("--v0-grid-opacity");
      }
      if (previousNoiseOpacity) {
        document.body.style.setProperty("--v0-noise-opacity", previousNoiseOpacity);
      } else {
        document.body.style.removeProperty("--v0-noise-opacity");
      }
    };
  }, []);

  const handleSelectNav = (navId: FigmaWorkspaceNav) => {
    const mappedToolSlug = TOOL_SLUG_BY_NAV[navId];
    const nextParams = new URLSearchParams(searchParams.toString());
    if (mappedToolSlug) {
      nextParams.set("tool", mappedToolSlug);
    } else {
      nextParams.delete("tool");
    }
    const nextQuery = nextParams.toString();
    const nextUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
    router.replace(nextUrl, { scroll: false });
  };

  return (
    <div className="figma-workspace-root h-full w-full min-h-0 flex flex-col bg-[#0d0d0d]">
      <Header />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar selectedNav={selectedNav} onSelectNav={handleSelectNav} />
        <Workspace toolId={selectedNav} />
        <ControlPanel toolId={selectedNav} />
      </div>
      <WelcomeTips />
    </div>
  );
}
