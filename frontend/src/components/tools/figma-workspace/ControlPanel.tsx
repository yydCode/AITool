import { Info } from "lucide-react";
import { useState } from "react";

interface ControlPanelProps {
  toolId: string;
}

export function ControlPanel({ toolId }: ControlPanelProps) {
  const [outputFormat, setOutputFormat] = useState("PNG");
  const [keepOriginalSize, setKeepOriginalSize] = useState(true);

  return (
    <aside
      data-testid="workspace-params-panel"
      className="h-full w-80 bg-[#1a1a1a] border-l border-white/10 flex flex-col"
    >
      <div className="p-4 border-b border-white/10">
        <h3 className="text-sm text-white">参数设置</h3>
        <p className="text-xs text-gray-500 mt-1">调整处理参数以获得最佳效果</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 背景移除参数 */}
        {toolId === "remove-bg" && (
          <>
            <div>
              <label className="text-sm text-gray-300 mb-2 block">识别类型</label>
              <select className="w-full px-3 py-2 bg-[#2a2a2a] border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 transition-colors">
                <option>通用识别</option>
                <option>人物识别</option>
                <option>产品识别</option>
                <option>动物识别</option>
                <option>车辆识别</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">选择合适的识别类型可提高准确度</p>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 block">边缘处理</label>
              <select className="w-full px-3 py-2 bg-[#2a2a2a] border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 transition-colors">
                <option>自动优化</option>
                <option>柔和边缘</option>
                <option>锐利边缘</option>
                <option>保留细节</option>
              </select>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>羽化程度</span>
                <span className="text-xs text-blue-400">30%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                defaultValue="30"
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>锐利</span>
                <span>柔和</span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="accent-blue-500" />
                <span className="text-sm text-gray-300">保留头发细节</span>
              </label>
            </div>
          </>
        )}

        {/* 图像放大参数 */}
        {toolId === "upscale" && (
          <>
            <div>
              <label className="text-sm text-gray-300 mb-2 block">放大倍数</label>
              <div className="grid grid-cols-4 gap-2">
                {["2x", "4x", "6x", "8x"].map((scale) => (
                  <button
                    key={scale}
                    className={`py-2 rounded-lg text-sm transition-colors ${
                      scale === "4x"
                        ? "bg-blue-600 text-white"
                        : "bg-[#2a2a2a] text-gray-400 hover:bg-[#333]"
                    }`}
                  >
                    {scale}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>降噪强度</span>
                <span className="text-xs text-blue-400">50%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                defaultValue="50"
                className="w-full accent-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">去除图像噪点，提升画质</p>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>锐化程度</span>
                <span className="text-xs text-blue-400">60%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                defaultValue="60"
                className="w-full accent-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">增强图像边缘清晰度</p>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 block">AI模型</label>
              <select className="w-full px-3 py-2 bg-[#2a2a2a] border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 transition-colors">
                <option>通用增强</option>
                <option>真实照片</option>
                <option>动漫插画</option>
                <option>艺术作品</option>
              </select>
            </div>
          </>
        )}

        {/* 魔法橡皮擦参数 */}
        {toolId === "magic-eraser" && (
          <>
            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>画笔大小</span>
                <span className="text-xs text-blue-400">50px</span>
              </label>
              <input
                type="range"
                min="5"
                max="200"
                defaultValue="50"
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>精细</span>
                <span>粗糙</span>
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 block">填充模式</label>
              <select className="w-full px-3 py-2 bg-[#2a2a2a] border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 transition-colors">
                <option>智能填充</option>
                <option>内容感知</option>
                <option>周围像素</option>
                <option>纹理合成</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">AI自动分析周围内容进行填充</p>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>填充精度</span>
                <span className="text-xs text-blue-400">高</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["标准", "高", "极高"].map((quality) => (
                  <button
                    key={quality}
                    className={`py-2 rounded-lg text-xs transition-colors ${
                      quality === "高"
                        ? "bg-blue-600 text-white"
                        : "bg-[#2a2a2a] text-gray-400 hover:bg-[#333]"
                    }`}
                  >
                    {quality}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-400">
                  精度越高，处理时间越长，但效果更自然
                </p>
              </div>
            </div>
          </>
        )}

        {/* 换背景参数 */}
        {toolId === "change-bg" && (
          <>
            <div>
              <label className="text-sm text-gray-300 mb-2 block">背景类型</label>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {["纯色", "渐变", "图片"].map((type) => (
                  <button
                    key={type}
                    className={`py-2 rounded-lg text-xs transition-colors ${
                      type === "纯色"
                        ? "bg-blue-600 text-white"
                        : "bg-[#2a2a2a] text-gray-400 hover:bg-[#333]"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>阴影强度</span>
                <span className="text-xs text-blue-400">40%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                defaultValue="40"
                className="w-full accent-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">为主体添加自然阴影效果</p>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>光照调整</span>
                <span className="text-xs text-blue-400">0%</span>
              </label>
              <input
                type="range"
                min="-50"
                max="50"
                defaultValue="0"
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>变暗</span>
                <span>变亮</span>
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>主体缩放</span>
                <span className="text-xs text-blue-400">100%</span>
              </label>
              <input
                type="range"
                min="50"
                max="150"
                defaultValue="100"
                className="w-full accent-blue-500"
              />
            </div>

            <div className="pt-3 border-t border-white/10 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="accent-blue-500" />
                <span className="text-sm text-gray-300">自动调色</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="accent-blue-500" />
                <span className="text-sm text-gray-300">边缘融合</span>
              </label>
            </div>
          </>
        )}

        {/* 通用输出设置 */}
        {toolId !== "home" && toolId !== "library" && toolId !== "settings" && (
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div>
              <label className="text-sm text-gray-300 mb-2 block">输出格式</label>
              <select
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value)}
                className="w-full px-3 py-2 bg-[#2a2a2a] border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option>PNG (透明背景)</option>
                <option>JPG (高质量)</option>
                <option>WebP (小体积)</option>
              </select>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-2 flex items-center justify-between">
                <span>输出质量</span>
                <span className="text-xs text-blue-400">90%</span>
              </label>
              <input
                type="range"
                min="60"
                max="100"
                defaultValue="90"
                className="w-full accent-blue-500"
              />
            </div>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm text-gray-300">保持原始尺寸</span>
              <input
                type="checkbox"
                checked={keepOriginalSize}
                onChange={(e) => setKeepOriginalSize(e.target.checked)}
                className="accent-blue-500"
              />
            </label>
          </div>
        )}

        {/* 处理信息提示 */}
        {toolId !== "home" && toolId !== "library" && toolId !== "settings" && (
          <div className="p-3 bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg">
            <div className="text-xs text-blue-400 mb-1 flex items-center gap-1">
              <span>⚡</span>
              预计处理时间
            </div>
            <div className="text-white text-sm">
              {toolId === "remove-bg" && "约 2-5 秒"}
              {toolId === "upscale" && "约 10-30 秒"}
              {toolId === "magic-eraser" && "约 3-8 秒"}
              {toolId === "change-bg" && "约 3-6 秒"}
            </div>
            <div className="text-xs text-gray-400 mt-1">
              实际时间取决于图片大小和复杂度
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
