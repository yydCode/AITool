import { Eraser, Folder, Home, Image as ImageIcon, Maximize2, Scissors, Settings } from "lucide-react";

type FigmaWorkspaceNav = "home" | "remove-bg" | "upscale" | "magic-eraser" | "change-bg" | "library" | "settings";

const navItems: Array<{
  id: FigmaWorkspaceNav;
  name: string;
  icon: typeof Home;
  toolSlug?: string;
}> = [
  { id: "home", name: "首页", icon: Home, toolSlug: "home" },
  { id: "remove-bg", name: "抠图", icon: Scissors, toolSlug: "background-remover" },
  { id: "upscale", name: "放大", icon: Maximize2, toolSlug: "image-upscaler" },
  { id: "magic-eraser", name: "消除", icon: Eraser, toolSlug: "magic-eraser" },
  { id: "change-bg", name: "换背景", icon: ImageIcon, toolSlug: "change-background" },
  { id: "library", name: "素材", icon: Folder },
  { id: "settings", name: "设置", icon: Settings },
];

interface SidebarProps {
  selectedNav: FigmaWorkspaceNav;
  onSelectNav: (navId: FigmaWorkspaceNav) => void;
}

export function Sidebar({ selectedNav, onSelectNav }: SidebarProps) {
  return (
    <aside
      data-testid="workspace-left-rail"
      className="h-full w-16 bg-[#1a1a1a] border-r border-white/10 flex flex-col items-center py-4"
    >
      <div className="w-10 h-10 mb-8 flex items-center justify-center">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg"></div>
      </div>

      <nav data-testid="workspace-tool-nav" className="flex-1 flex flex-col gap-1 w-full px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectNav(item.id)}
              data-tool-slug={item.toolSlug}
              data-active={isSelected ? "true" : "false"}
              className={`w-full h-12 flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors ${
                isSelected
                  ? "bg-white/10 text-white"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
              title={item.name}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px]">{item.name}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
