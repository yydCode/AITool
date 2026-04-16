import { Download, Maximize2, RefreshCw, Upload, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";

import { ImageWithFallback } from "../figma/ImageWithFallback";

interface RemoveBackgroundToolProps {
  onImageUpload?: () => void;
}

export function RemoveBackgroundTool({ onImageUpload }: RemoveBackgroundToolProps) {
  const [hasImage, setHasImage] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showComparison, setShowComparison] = useState(true);

  const handleUpload = () => {
    setHasImage(true);
    setIsProcessing(true);
    // 模拟API处理
    setTimeout(() => setIsProcessing(false), 2000);
    onImageUpload?.();
  };

  const handleProcess = () => {
    setIsProcessing(true);
    setTimeout(() => setIsProcessing(false), 2000);
  };

  return (
    <main data-testid="unified-workspace-main" className="flex-1 flex flex-col bg-[#0d0d0d]">
      {/* 工具栏 */}
      <div className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg text-white">背景移除</h2>
          <p className="text-sm text-gray-400 mt-0.5">
            AI智能识别主体并移除背景，支持人物、产品、动物等多种类型
          </p>
        </div>
        {hasImage && !isProcessing && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleProcess}
              className="px-4 py-2 bg-white/10 border border-white/20 text-white rounded-lg hover:bg-white/15 transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              重新处理
            </button>
            <button className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2">
              <Download className="w-4 h-4" />
              下载结果
            </button>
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
            {/* 查看模式切换 */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowComparison(true)}
                  className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                    showComparison
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  对比视图
                </button>
                <button
                  onClick={() => setShowComparison(false)}
                  className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                    !showComparison
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  单独视图
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors">
                  <ZoomOut className="w-4 h-4 text-gray-300" />
                </button>
                <span className="text-sm text-gray-400">100%</span>
                <button className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors">
                  <ZoomIn className="w-4 h-4 text-gray-300" />
                </button>
                <button className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors">
                  <Maximize2 className="w-4 h-4 text-gray-300" />
                </button>
              </div>
            </div>

            {/* 图片对比区域 */}
            {showComparison ? (
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-gray-400">原图</span>
                    <span className="text-xs text-gray-500">1920 × 1080</span>
                  </div>
                  <div className="aspect-[4/3] bg-gradient-to-br from-gray-900 to-gray-800 rounded-lg overflow-hidden border border-white/10">
                    <ImageWithFallback
                      src="https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&q=80"
                      alt="Original"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-gray-400">处理结果</span>
                    {isProcessing ? (
                      <span className="text-xs text-yellow-400 flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        处理中...
                      </span>
                    ) : (
                      <span className="text-xs text-green-400">处理完成</span>
                    )}
                  </div>
                  <div className="aspect-[4/3] bg-[length:20px_20px] bg-[linear-gradient(45deg,#2a2a2a_25%,transparent_25%,transparent_75%,#2a2a2a_75%,#2a2a2a),linear-gradient(45deg,#2a2a2a_25%,transparent_25%,transparent_75%,#2a2a2a_75%,#2a2a2a)] bg-[position:0_0,10px_10px] rounded-lg overflow-hidden border-2 border-blue-500/30 relative">
                    {isProcessing ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <div className="text-center">
                          <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-2" />
                          <p className="text-sm text-gray-300">AI正在处理...</p>
                        </div>
                      </div>
                    ) : (
                      <ImageWithFallback
                        src="https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&q=80"
                        alt="Processed"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">处理结果</span>
                  {isProcessing ? (
                    <span className="text-xs text-yellow-400 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      处理中...
                    </span>
                  ) : (
                    <span className="text-xs text-green-400">处理完成</span>
                  )}
                </div>
                <div className="aspect-[4/3] bg-[length:20px_20px] bg-[linear-gradient(45deg,#2a2a2a_25%,transparent_25%,transparent_75%,#2a2a2a_75%,#2a2a2a),linear-gradient(45deg,#2a2a2a_25%,transparent_25%,transparent_75%,#2a2a2a_75%,#2a2a2a)] bg-[position:0_0,10px_10px] rounded-lg overflow-hidden border-2 border-blue-500/30">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&q=80"
                    alt="Processed"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
