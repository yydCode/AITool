import { Home, Scissors, Maximize2, Eraser, Image as ImageIcon, Folder, Settings } from 'lucide-react';

const navItems = [
  { id: 'home', name: '首页', icon: Home },
  { id: 'remove-bg', name: '抠图', icon: Scissors },
  { id: 'upscale', name: '放大', icon: Maximize2 },
  { id: 'magic-eraser', name: '消除', icon: Eraser },
  { id: 'change-bg', name: '换背景', icon: ImageIcon },
  { id: 'library', name: '素材', icon: Folder },
  { id: 'settings', name: '设置', icon: Settings },
];

interface SidebarProps {
  selectedNav: string;
  onSelectNav: (navId: string) => void;
}

export function Sidebar({ selectedNav, onSelectNav }: SidebarProps) {
  return (
    <div className="w-16 bg-[#1a1a1a] border-r border-white/10 flex flex-col items-center py-4">
      <div className="w-10 h-10 mb-8 flex items-center justify-center">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg"></div>
      </div>

      <div className="flex-1 flex flex-col gap-1 w-full px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectNav(item.id)}
              className={`w-full h-12 flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors ${
                isSelected
                  ? 'bg-white/10 text-white'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
              title={item.name}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px]">{item.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
