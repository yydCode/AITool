"use client";

import Link from "next/link";
import {
  BellRing,
  Droplets,
  Eraser,
  FolderOpen,
  Home,
  ImagePlus,
  Scissors,
  Settings,
  Sparkles,
  Upload,
  UserRound,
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
  icon: "library" | "account" | "home" | "assets" | "settings" | "notification";
  isActive?: boolean;
}

interface WorkspaceSidebarProps {
  brandTitle: string;
  brandSubtitle: string;
  switcherLabel: string;
  tools: WorkspaceToolSwitchItem[];
  topActions: WorkspaceSidebarAction[];
  bottomActions: WorkspaceSidebarAction[];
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
  account: UserRound,
  home: Home,
  assets: Upload,
  settings: Settings,
  notification: BellRing,
};

const toolIconMap: Record<string, LucideIcon> = {
  "background-remover": Scissors,
  "image-upscaler": ZoomIn,
  "magic-eraser": Eraser,
  "change-background": ImagePlus,
  "watermark-remover": Droplets,
};

function RailTooltip({ label }: { label: string }) {
  return (
    <span className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/15 bg-[#101215] px-2.5 py-1.5 text-xs text-zinc-100 shadow-[0_8px_24px_-16px_rgba(0,0,0,0.9)] group-hover:block group-focus-within:block">
      {label}
    </span>
  );
}

function WorkspaceToolRailItem({
  tool,
  onClick,
}: {
  tool: WorkspaceToolSwitchItem;
  onClick: () => void;
}) {
  const Icon = toolIconMap[tool.slug] ?? Sparkles;

  return (
    <div className="group relative">
      <button
        type="button"
        title={tool.title}
        aria-label={tool.title}
        aria-current={tool.isActive ? "page" : undefined}
        data-tool-slug={tool.slug}
        data-active={tool.isActive ? "true" : "false"}
        onClick={onClick}
        className={[
          "flex h-12 w-full flex-col items-center justify-center gap-0.5 rounded-lg border px-1 text-zinc-400 transition-colors",
          tool.isActive
            ? "border-white/12 bg-white/10 text-white"
            : "border-transparent hover:border-white/8 hover:bg-white/5 hover:text-white",
        ].join(" ")}
      >
        <Icon className="h-5 w-5" />
        <span className="max-w-full truncate text-[10px]">{tool.title}</span>
      </button>
      <RailTooltip label={tool.title} />
    </div>
  );
}

function WorkspaceSidebarActionItem({ action }: { action: WorkspaceSidebarAction }) {
  const Icon = sidebarActionIconMap[action.icon];
  return (
    <div className="group relative">
      <Link
        href={action.href}
        title={action.label}
        aria-label={action.label}
        data-testid={`workspace-rail-action-${action.id}`}
        className={[
          "flex h-12 w-full flex-col items-center justify-center gap-0.5 rounded-lg border px-1 transition-colors",
          action.isActive
            ? "border-white/12 bg-white/10 text-white"
            : "border-transparent text-zinc-500 hover:border-white/8 hover:bg-white/5 hover:text-white",
        ].join(" ")}
      >
        <Icon className="h-5 w-5" />
        <span className="max-w-full truncate text-[10px]">{action.label}</span>
      </Link>
      <RailTooltip label={action.label} />
    </div>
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
 * 左侧轨道只承担“全局入口 + 工具切换”两类职责：
 * - 图标密度和 hover 提示都对齐截图风格；
 * - 保持 72px 窄轨，避免把执行区宽度挤压得过窄；
 * - 移动端继续使用抽屉，不改变当前信息架构。
 */
export function WorkspaceSidebar({
  brandTitle,
  brandSubtitle,
  switcherLabel,
  tools,
  topActions,
  bottomActions,
  onSelectTool,
}: WorkspaceSidebarProps) {
  return (
    <aside
      data-testid="workspace-left-rail"
      className="hidden w-16 shrink-0 border-r border-white/10 bg-[#1a1a1a] xl:flex xl:flex-col xl:items-center xl:py-4"
    >
      <div className="mb-8 flex h-10 w-10 items-center justify-center">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-[0_12px_28px_-18px_rgba(59,130,246,0.8)]">
          <Sparkles className="h-4.5 w-4.5" />
        </div>
        <span className="sr-only">{brandTitle}</span>
      </div>

      <div className="sr-only">
        <p>{brandTitle}</p>
        <p>{brandSubtitle}</p>
      </div>

      <div className="mb-3 flex w-full flex-col gap-1 px-2">
        {topActions.map((action) => (
          <WorkspaceSidebarActionItem key={action.id} action={action} />
        ))}
      </div>

      <WorkspaceToolSwitchList switcherLabel={switcherLabel} tools={tools} onSelectTool={onSelectTool} variant="rail" />

      <div className="mt-auto flex w-full flex-col gap-1 px-2">
        {bottomActions.map((action) => (
          <WorkspaceSidebarActionItem key={action.id} action={action} />
        ))}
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
      <nav aria-label={switcherLabel} data-testid="workspace-tool-nav" className="flex w-full flex-1 flex-col gap-1 px-2">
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
