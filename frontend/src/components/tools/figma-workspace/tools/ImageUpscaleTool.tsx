import { Download, RefreshCw, Upload, ZoomIn } from "lucide-react";
import { useState } from "react";

import { ImageWithFallback } from "../figma/ImageWithFallback";

export function ImageUpscaleTool() {
  const [hasImage, setHasImage] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedScale, setSelectedScale] = useState<'2x' | '4x' | '6x' | '8x'>('4x');

  const handleUpload = () => {
    setHasImage(true);
  };

  const handleProcess = () => {
    setIsProcessing(true);
    setTimeout(() => setIsProcessing(false), 3000);
  };

  return (
    <main data-testid="unified-workspace-main" className="flex-1 flex flex-col bg-[#0d0d0d]">
      {/* 工具栏 */}
      <div className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg text-white">图像放大</h2>
          <p className="text-sm text-gray-400 mt-0.5">
            AI超分辨率技术，最高支持8倍放大且不失真
          </p>
        </div>
        {hasImage && (
          <div className="flex items-center gap-2">
            {!isProcessing && (
              <>
                <button
                  onClick={handleProcess}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  开始放大
                </button>
                <button className="px-4 py-2 bg-white/10 border border-white/20 text-white rounded-lg hover:bg-white/15 transition-colors flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  下载结果
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* 主工作区 */}
      <div className="flex-1 p-6 overflow-y-auto">
        {!hasImage ? (
          <div className="h-full flex items-center justify-center">
            <button
              onClick={handleUpload}
              className="w-full max-w-2xl aspect-[4/3] border-2 border-dashed border-white/20 rounded-xl hover:border-blue-500/50 hover:bg-white/5 transition-all flex flex-col items-center justify-center gap-4 group"
            >
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-blue-500/10 transition-colors">
                <Upload className="w-10 h-10 text-gray-500 group-hover:text-blue-400 transition-colors" />
              </div>
              <div className="text-center">
                <p className="text-white text-lg mb-1">点击上传或拖拽图片到此处</p>
                <p className="text-sm text-gray-400">
                  支持 JPG, PNG, WebP 格式，最大 10MB
                </p>
              </div>
            </button>
          </div>
        ) : (
          <div className="w-full max-w-6xl mx-auto">
            {/* 放大倍数选择 */}
            <div className="mb-6 p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-300">选择放大倍数</span>
                <span className="text-xs text-gray-500">
                  原始尺寸: 1920 × 1080 → 目标尺寸:{' '}
                  {1920 * parseInt(selectedScale)}×{1080 * parseInt(selectedScale)}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-3">
                {(['2x', '4x', '6x', '8x'] as const).map((scale) => (
                  <button
                    key={scale}
                    onClick={() => setSelectedScale(scale)}
                    className={`py-3 rounded-lg text-sm transition-all ${
                      selectedScale === scale
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                        : 'bg-[#2a2a2a] text-gray-400 hover:bg-[#333]'
                    }`}
                  >
                    <div className="font-semibold">{scale}</div>
                    <div className="text-xs opacity-70 mt-0.5">
                      {scale === '2x' && '最快'}
                      {scale === '4x' && '推荐'}
                      {scale === '6x' && '高质量'}
                      {scale === '8x' && '极致'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 图片对比区域 */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">原图</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">1920 × 1080</span>
                    <button className="p-1 hover:bg-white/10 rounded">
                      <ZoomIn className="w-3 h-3 text-gray-400" />
                    </button>
                  </div>
                </div>
                <div className="aspect-[4/3] bg-gradient-to-br from-gray-900 to-gray-800 rounded-lg overflow-hidden border border-white/10">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=800&q=80"
                    alt="Original"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 p-2 bg-white/5 rounded text-xs text-gray-400 flex items-center justify-between">
                  <span>文件大小: 2.3 MB</span>
                  <span>质量: 中等</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">放大后</span>
                  <div className="flex items-center gap-2">
                    {isProcessing ? (
                      <span className="text-xs text-yellow-400 flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        处理中...
                      </span>
                    ) : (
                      <>
                        <span className="text-xs text-green-400">
                          {1920 * parseInt(selectedScale)} × {1080 * parseInt(selectedScale)}
                        </span>
                        <button className="p-1 hover:bg-white/10 rounded">
                          <ZoomIn className="w-3 h-3 text-gray-400" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="aspect-[4/3] bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-lg overflow-hidden border-2 border-blue-500/30 relative">
                  {isProcessing ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <div className="text-center">
                        <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-2" />
                        <p className="text-sm text-gray-300">AI正在放大图像...</p>
                        <div className="mt-3 w-48 h-1.5 bg-white/10 rounded-full overflow-hidden mx-auto">
                          <div className="h-full bg-blue-500 rounded-full animate-pulse w-2/3"></div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <ImageWithFallback
                      src="https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=1600&q=100"
                      alt="Upscaled"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                {!isProcessing && (
                  <div className="mt-2 p-2 bg-blue-500/10 border border-blue-500/30 rounded text-xs flex items-center justify-between">
                    <span className="text-blue-400">文件大小: 18.5 MB</span>
                    <span className="text-green-400">质量: 极高</span>
                  </div>
                )}
              </div>
            </div>

            {/* 预计时间提示 */}
            {!isProcessing && (
              <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-yellow-400">ℹ</span>
                </div>
                <div className="flex-1">
                  <p className="text-sm text-yellow-400 mb-1">处理时间提示</p>
                  <p className="text-xs text-gray-400">
                    {selectedScale === '2x' && '预计处理时间: 5-10秒'}
                    {selectedScale === '4x' && '预计处理时间: 10-20秒'}
                    {selectedScale === '6x' && '预计处理时间: 20-30秒'}
                    {selectedScale === '8x' && '预计处理时间: 30-45秒，处理时间较长请耐心等待'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
