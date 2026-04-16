import { Bell, User, Coins, Gift, Crown } from 'lucide-react';

export function Header() {
  return (
    <header className="h-14 bg-[#1a1a1a] border-b border-white/10 flex items-center justify-between px-6">
      <div className="flex items-center gap-6">
        <div className="text-sm text-gray-400">API开放平台</div>
      </div>

      <div className="flex items-center gap-3">
        <button className="px-3 py-1.5 bg-gradient-to-r from-yellow-600 to-yellow-500 text-white rounded-lg hover:opacity-90 transition-opacity flex items-center gap-1.5 text-sm">
          <Crown className="w-4 h-4" />
          超级会员
        </button>

        <div className="flex items-center gap-4 px-3 py-1.5 bg-white/5 rounded-lg">
          <div className="flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-yellow-500" />
            <span className="text-sm text-white">免费积分</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm text-white">6642</span>
          </div>
        </div>

        <button className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors text-sm">
          首充优惠
        </button>

        <button className="p-2 hover:bg-white/5 rounded-lg transition-colors relative">
          <Gift className="w-5 h-5 text-gray-300" />
        </button>

        <button className="p-2 hover:bg-white/5 rounded-lg transition-colors relative">
          <Bell className="w-5 h-5 text-gray-300" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        <button className="flex items-center gap-2 px-2 py-1 hover:bg-white/5 rounded-lg transition-colors">
          <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
        </button>
      </div>
    </header>
  );
}
