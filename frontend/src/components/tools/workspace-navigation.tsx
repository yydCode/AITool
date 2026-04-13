"use client";

import Link from "next/link";
import {
  CircleUserRound,
  Droplets,
  Eraser,
  FolderOpen,
  ImagePlus,
  Scissors,
  Sparkles,
  ZoomIn,
  type LucideIcon,
} from "lucide-react";

interface WorkspaceToolSwitchItem {
  slug: string;
  title: string;
  description: string;
  isActive: boolean;
  isAvailable: boolean;
}

export interface WorkspaceSidebarAction {
  id: string;
  href: string;
  label: string;
  icon: "library" | "account";
}

interface WorkspaceSidebarProps {
  brandTitle: string;
  brandSubtitle: string;
  switcherLabel: string;
  tools: WorkspaceToolSwitchItem[];
  actions: WorkspaceSidebarAction[];
  onSelectTool: (slug: string) => void;
}

interface WorkspaceToolSwitchListProps {
  switcherLabel: string;
  tools: WorkspaceToolSwitchItem[];
  onSelectTool: (slug: string) => void;
  variant?: "rail" | "drawer";
}

const sidebarActionIconMap: Record<WorkspaceSidebarAction["icon"], LucideIcon> = {
  library: FolderOpen,
  account: CircleUserRound,
};

const toolIconMap: Record<string, LucideIcon> = {
  "background-remover": Scissors,
  "image-upscaler": ZoomIn,
  "magic-eraser": Eraser,
  "change-background": ImagePlus,
  "watermark-remover": Droplets,
};

function WorkspaceToolRailItem({
  tool,
  onClick,
}: {
  tool: WorkspaceToolSwitchItem;
  onClick: () => void;
}) {
  const Icon = toolIconMap[tool.slug] ?? Sparkles;

  return (
    <button
      type="button"
      title={tool.title}
      aria-current={tool.isActive ? "page" : undefined}
      data-tool-slug={tool.slug}
      data-active={tool.isActive ? "true" : "false"}
      onClick={onClick}
      className={[
        "flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] transition-colors",
        tool.isActive
          ? "border-white/10 bg-white/10 text-white"
          : "border-transparent text-zinc-500 hover:border-white/6 hover:bg-white/5 hover:text-white",
      ].join(" ")}
    >
      <Icon className="h-4.5 w-4.5" />
      <span className="leading-none">{tool.title}</span>
    </button>
  );
}

function WorkspaceToolDrawerItem({
  tool,
  onClick,
}: {
  tool: WorkspaceToolSwitchItem;
  onClick: () => void;
}) {
  const Icon = toolIconMap[tool.slug] ?? Sparkles;

  return (
    <button
      type="button"
      aria-current={tool.isActive ? "page" : undefined}
      data-tool-slug={tool.slug}
      data-active={tool.isActive ? "true" : "false"}
      onClick={onClick}
      className={[
        "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
        tool.isActive
          ? "border-white/10 bg-white/10 text-white"
          : "border-white/5 bg-white/[0.02] text-zinc-300 hover:border-white/10 hover:bg-white/[0.04]",
      ].join(" ")}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-black/30 text-zinc-100">
        <Icon className="h-4.5 w-4.5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-sm font-medium">{tool.title}</p>
          <span className={tool.isAvailable ? "text-[11px] text-emerald-400" : "text-[11px] text-zinc-500"}>
            {tool.isAvailable ? "Live" : "Off"}
          </span>
        </div>
        <p className="mt-1 truncate text-xs text-zinc-500">{tool.description}</p>
      </div>
    </button>
  );
}

/**
 * 工作台侧栏改成 Figma Make 类似的单轨工具栏：
 * - 左侧只承担工具切换与工作台级入口；
 * - 桌面端保持 64px 图标轨道，避免旧方案的多层导航与说明卡回潮；
 * - 移动端由抽屉视图补足文字说明，保证可发现性。
 */
export function WorkspaceSidebar({
  brandTitle,
  brandSubtitle,
  switcherLabel,
  tools,
  actions,
  onSelectTool,
}: WorkspaceSidebarProps) {
  return (
    <aside className="hidden w-16 shrink-0 border-r border-white/10 bg-[#1a1a1a] xl:flex xl:flex-col xl:items-center xl:py-4">
      <div className="mb-8 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-[0_10px_24px_-14px_rgba(59,130,246,0.75)]">
        <Sparkles className="h-4.5 w-4.5" />
        <span className="sr-only">{brandTitle}</span>
      </div>

      <div className="sr-only">
        <p>{brandTitle}</p>
        <p>{brandSubtitle}</p>
      </div>

      <WorkspaceToolSwitchList switcherLabel={switcherLabel} tools={tools} onSelectTool={onSelectTool} variant="rail" />

      <div className="mt-auto flex flex-col gap-2 px-2">
        {actions.map((action) => {
          const Icon = sidebarActionIconMap[action.icon];

          return (
            <Link
              key={action.id}
              href={action.href}
              title={action.label}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-zinc-500 transition-colors hover:border-white/6 hover:bg-white/5 hover:text-white"
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="sr-only">{action.label}</span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}

export function WorkspaceToolSwitchList({
  switcherLabel,
  tools,
  onSelectTool,
  variant = "drawer",
}: WorkspaceToolSwitchListProps) {
  if (variant === "rail") {
    return (
      <nav aria-label={switcherLabel} data-testid="workspace-tool-nav" className="flex flex-1 flex-col gap-1 px-2">
        {tools.map((tool) => (
          <WorkspaceToolRailItem key={tool.slug} tool={tool} onClick={() => onSelectTool(tool.slug)} />
        ))}
      </nav>
    );
  }

  return (
    <nav aria-label={switcherLabel} data-testid="workspace-tool-nav" className="grid gap-2">
      {tools.map((tool) => (
        <WorkspaceToolDrawerItem key={tool.slug} tool={tool} onClick={() => onSelectTool(tool.slug)} />
      ))}
    </nav>
  );
}
