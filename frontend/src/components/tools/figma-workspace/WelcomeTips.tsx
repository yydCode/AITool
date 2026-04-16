import { Info, X } from 'lucide-react';
import { useState } from 'react';

export function WelcomeTips() {
  const [isVisible, setIsVisible] = useState(false);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 right-6 w-96 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl shadow-2xl overflow-hidden z-50 animate-in slide-in-from-bottom-5">
      <div className="p-5 text-white">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
              <Info className="w-5 h-5" />
            </div>
            <h3 className="font-semibold">欢迎使用图片AI工具平台</h3>
          </div>
          <button
            onClick={() => setIsVisible(false)}
            className="p-1 hover:bg-white/20 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 text-sm">
          <p className="opacity-90">
            这是一个基于字节跳动火山引擎AI服务的图像处理平台。
          </p>
          
          <div className="pt-2 border-t border-white/20 space-y-2">
            <div className="flex items-start gap-2">
              <span className="text-yellow-300">✂️</span>
              <div>
                <div className="font-medium">背景移除</div>
                <div className="text-xs opacity-75">智能识别主体，一键抠图</div>
              </div>
            </div>
            
            <div className="flex items-start gap-2">
              <span className="text-yellow-300">🔍</span>
              <div>
                <div className="font-medium">图像放大</div>
                <div className="text-xs opacity-75">AI超分辨率，最高8倍放大</div>
              </div>
            </div>
            
            <div className="flex items-start gap-2">
              <span className="text-yellow-300">🧹</span>
              <div>
                <div className="font-medium">魔法橡皮擦</div>
                <div className="text-xs opacity-75">涂抹需要移除的区域</div>
              </div>
            </div>
            
            <div className="flex items-start gap-2">
              <span className="text-yellow-300">🖼️</span>
              <div>
                <div className="font-medium">换背景</div>
                <div className="text-xs opacity-75">一键更换图片背景</div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/20">
            <p className="text-xs opacity-75">
              💡 当前为演示版本，使用模拟数据展示功能。
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsVisible(false)}
          className="mt-4 w-full py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
        >
          开始使用
        </button>
      </div>
    </div>
  );
}
