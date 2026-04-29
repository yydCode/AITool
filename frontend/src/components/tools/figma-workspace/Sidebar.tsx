import Image, { type ImageLoaderProps } from "next/image";
import { PenLine, Sparkles, SquareDashedMousePointer } from "lucide-react";

export type WorkspaceMode = "generate" | "edit" | "repair";
export type WorkspaceDensity = "regular" | "condensed" | "compact";
export type WorkspaceViewportMode = "desktop" | "stacked" | "mobile";

export interface WorkspaceVersionItem {
  id: string;
  title: string;
  timeLabel: string;
  thumbnailUrl?: string | null;
  thumbnailObjectPosition?: string;
  current?: boolean;
}

interface SidebarProps {
  density: WorkspaceDensity;
  viewportMode: WorkspaceViewportMode;
  selectedMode: WorkspaceMode;
  onSelectMode: (mode: WorkspaceMode) => void;
  versions: WorkspaceVersionItem[];
}

const modeItems: Array<{
  id: WorkspaceMode;
  label: string;
  icon: typeof Sparkles;
}> = [
  { id: "generate", label: "Generate", icon: Sparkles },
  { id: "edit", label: "Edit", icon: PenLine },
  { id: "repair", label: "Repair", icon: SquareDashedMousePointer },
];

/**
 * 左侧栏按高保真稿只保留两个职责：
 * - 上半区切模式
 * - 下半区看当前会话版本
 *
 * 旧的按工具切换和升级卡都移除，保证视觉和认知都更克制。
 */
function passthroughLoader({ src }: ImageLoaderProps) {
  return src;
}

export function Sidebar({ density, viewportMode, selectedMode, onSelectMode, versions }: SidebarProps) {
  const isCondensed = density !== "regular";
  const isCompact = density === "compact";
  const isStacked = viewportMode !== "desktop";
  const isMobile = viewportMode === "mobile";

  if (isStacked) {
    return (
      <aside
        data-testid="workspace-left-rail"
        className="border-b border-[rgba(15,23,42,0.08)] bg-[rgba(250,250,250,0.86)] px-4 py-3 backdrop-blur-sm"
      >
        <div className="space-y-3">
          <section>
            <div className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-[color:var(--v0-text)]">Mode</div>
            <nav data-testid="workspace-tool-nav" className={isMobile ? "grid grid-cols-2 gap-2" : "grid grid-cols-4 gap-2"}>
              {modeItems.map((item) => {
                const Icon = item.icon;
                const active = selectedMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectMode(item.id)}
                    data-mode-id={item.id}
                    data-active={active ? "true" : "false"}
                    className={[
                      "flex items-center gap-2 rounded-2xl border px-3 py-3 text-left transition-all",
                      active
                        ? "border-[rgba(15,23,42,0.18)] bg-white shadow-[0_16px_30px_-24px_rgba(15,23,42,0.22)]"
                        : "border-[rgba(15,23,42,0.06)] bg-[rgba(255,255,255,0.35)] hover:bg-white",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "grid h-8 w-8 shrink-0 place-items-center rounded-xl",
                        active ? "bg-[rgba(15,23,42,0.06)] text-[color:var(--v0-text)]" : "text-[color:var(--v0-text-2)]",
                      ].join(" ")}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className={active ? "truncate text-[14px] font-medium text-[color:var(--v0-text)]" : "truncate text-[14px] text-[color:var(--v0-text-2)]"}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
              <div className="sr-only">
                <button type="button" data-tool-slug="generate" data-active={selectedMode === "generate" ? "true" : "false"} />
                <button type="button" data-tool-slug="edit" data-active={selectedMode === "edit" ? "true" : "false"} />
                <button type="button" data-tool-slug="repair" data-active={selectedMode === "repair" ? "true" : "false"} />
              </div>
            </nav>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[color:var(--v0-text)]">Versions</span>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-xl border border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.7)] px-3 py-1.5 text-[12px] font-medium text-[color:var(--v0-text-2)]"
              >
                + New
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {versions.map((version) => (
                <article
                  key={version.id}
                  className="flex min-w-[132px] items-center gap-3 rounded-2xl border border-[rgba(15,23,42,0.06)] bg-[rgba(255,255,255,0.66)] p-2.5 shadow-[0_10px_20px_-18px_rgba(15,23,42,0.16)]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[rgba(15,23,42,0.05)]">
                    {version.thumbnailUrl ? (
                      <Image
                        loader={passthroughLoader}
                        unoptimized
                        src={version.thumbnailUrl}
                        alt={version.title}
                        width={48}
                        height={48}
                        className="h-full w-full object-cover"
                        style={version.thumbnailObjectPosition ? { objectPosition: version.thumbnailObjectPosition } : undefined}
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-[rgba(15,23,42,0.08)]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[13px] font-medium text-[color:var(--v0-text)]">{version.title}</p>
                      {version.current ? (
                        <span className="rounded-full bg-[rgba(117,142,109,0.14)] px-2 py-0.5 text-[10px] font-medium text-[#6c8560]">Current</span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] text-[color:var(--v0-text-3)]">{version.timeLabel}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </aside>
    );
  }

  return (
    <aside
      data-testid="workspace-left-rail"
      className={[
        "flex h-full w-full min-w-0 flex-col border-r border-[rgba(15,23,42,0.08)] bg-[rgba(250,250,250,0.9)] px-[clamp(12px,1vw,16px)] max-[1360px]:px-3",
        isCompact ? "py-4" : isCondensed ? "py-5" : "py-6",
      ].join(" ")}
    >
      <div className={[isCompact ? "mb-3.5" : "mb-5", "px-1 text-[13px] font-semibold uppercase tracking-[0.14em] text-[color:var(--v0-text)]"].join(" ")}>
        Mode
      </div>

      <nav data-testid="workspace-tool-nav" className="space-y-2">
        {modeItems.map((item) => {
          const Icon = item.icon;
          const active = selectedMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMode(item.id)}
              data-mode-id={item.id}
              data-active={active ? "true" : "false"}
              className={[
                "flex h-[clamp(52px,5.8vh,56px)] w-full items-center gap-3 rounded-2xl border px-[clamp(12px,1vw,16px)] text-left transition-all max-[1360px]:gap-2 max-[1360px]:px-3",
                active
                  ? "border-[rgba(15,23,42,0.18)] bg-white shadow-[0_16px_30px_-24px_rgba(15,23,42,0.22)]"
                  : "border-[rgba(15,23,42,0.06)] bg-[rgba(255,255,255,0.35)] hover:bg-white",
              ].join(" ")}
            >
              <span
                className={[
                  "grid h-8 w-8 place-items-center rounded-xl",
                  active ? "bg-[rgba(15,23,42,0.06)] text-[color:var(--v0-text)]" : "text-[color:var(--v0-text-2)]",
                ].join(" ")}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span
                className={active ? "text-[16px] font-medium text-[color:var(--v0-text)] max-[1360px]:text-[15px]" : "text-[16px] text-[color:var(--v0-text-2)] max-[1360px]:text-[15px]"}
              >
                {item.label}
              </span>
            </button>
          );
        })}

        {/**
         * 兼容既有 Playwright / 回归链路的 legacy bridge。
         *
         * 新工作台已经改成模式驱动，但仓库里仍有若干工具 slug 路由会导流到这里。
         * 这里保留一个极轻的工具桥接区，既不破坏高保真布局，也不丢掉路由锚点。
         */}
        <div className="sr-only">
          <button type="button" data-tool-slug="generate" data-active={selectedMode === "generate" ? "true" : "false"} />
          <button type="button" data-tool-slug="edit" data-active={selectedMode === "edit" ? "true" : "false"} />
          <button type="button" data-tool-slug="repair" data-active={selectedMode === "repair" ? "true" : "false"} />
        </div>
      </nav>

      <div className={[isCompact ? "mt-5" : isCondensed ? "mt-6" : "mt-8", "px-1 text-[13px] font-semibold uppercase tracking-[0.14em] text-[color:var(--v0-text)]"].join(" ")}>
        Versions
      </div>

      <div className={["mt-4 flex min-h-0 flex-1 flex-col overflow-hidden", isCompact ? "gap-2" : "gap-3"].join(" ")}>
        {versions.map((version) => (
          <article
            key={version.id}
            className={[
              "rounded-2xl border border-[rgba(15,23,42,0.06)] bg-[rgba(255,255,255,0.58)] p-[clamp(10px,0.9vw,12px)] shadow-[0_10px_20px_-18px_rgba(15,23,42,0.16)]",
              isCompact ? "h-[76px]" : isCondensed ? "h-[84px]" : "h-24",
            ].join(" ")}
          >
            <div className="flex items-center gap-3">
              <div
                className={[
                  "flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[rgba(15,23,42,0.05)]",
                  isCompact ? "h-[52px] w-[52px]" : isCondensed ? "h-[60px] w-[60px]" : "h-[72px] w-[72px]",
                ].join(" ")}
              >
                {version.thumbnailUrl ? (
                  <Image
                    loader={passthroughLoader}
                    unoptimized
                    src={version.thumbnailUrl}
                    alt={version.title}
                    width={72}
                    height={72}
                    className="h-full w-full object-cover"
                    style={version.thumbnailObjectPosition ? { objectPosition: version.thumbnailObjectPosition } : undefined}
                  />
                ) : (
                  <div className="h-10 w-10 rounded-full bg-[rgba(15,23,42,0.08)]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className={["truncate font-medium text-[color:var(--v0-text)]", isCompact ? "text-[13px]" : isCondensed ? "text-[14px]" : "text-[15px]"].join(" ")}>
                    {version.title}
                  </p>
                  {version.current ? (
                    <span className="rounded-full bg-[rgba(117,142,109,0.14)] px-2 py-0.5 text-[11px] font-medium text-[#6c8560]">Current</span>
                  ) : null}
                </div>
                <p className={["mt-1 text-[color:var(--v0-text-3)]", isCompact ? "text-[11px]" : isCondensed ? "text-[12px]" : "text-[13px]"].join(" ")}>
                  {version.timeLabel}
                </p>
              </div>
            </div>
          </article>
        ))}

        <button
          type="button"
          className={[
            "mt-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.58)] px-4 text-sm font-medium text-[color:var(--v0-text-2)] transition-colors hover:bg-white",
            isCompact ? "h-10" : "h-12",
          ].join(" ")}
        >
          <span className="text-lg leading-none">+</span>
          New Version
        </button>
      </div>
    </aside>
  );
}
