import { Download, Image as ImageIcon, Palette, RefreshCw, Upload } from "lucide-react";
import { useState } from "react";

import { ImageWithFallback } from "../figma/ImageWithFallback";

type BackgroundType = 'solid' | 'gradient' | 'image' | 'scene';

const solidColors = [
  { name: '白色', value: '#ffffff' },
  { name: '黑色', value: '#000000' },
  { name: '蓝色', value: '#3b82f6' },
  { name: '绿色', value: '#10b981' },
  { name: '橙色', value: '#f59e0b' },
  { name: '红色', value: '#ef4444' },
  { name: '紫色', value: '#8b5cf6' },
  { name: '粉色', value: '#ec4899' },
];

const gradientPresets = [
  { name: '日落', value: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)' },
  { name: '海洋', value: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)' },
  { name: '森林', value: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)' },
  { name: '薰衣草', value: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)' },
];

const sceneBackgrounds = [
  {
    name: '工作室',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80',
  },
  {
    name: '自然',
    url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=80',
  },
  {
    name: '现代',
    url: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&q=80',
  },
  {
    name: '简约',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80',
  },
];

export function ChangeBackgroundTool() {
  const [hasImage, setHasImage] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [backgroundType, setBackgroundType] = useState<BackgroundType>('solid');
  const [selectedColor, setSelectedColor] = useState('#ffffff');
  const [selectedGradient, setSelectedGradient] = useState(gradientPresets[0].value);
  const [selectedScene, setSelectedScene] = useState(sceneBackgrounds[0].url);

  const handleUpload = () => {
    setHasImage(true);
  };

  const handleProcess = () => {
    setIsProcessing(true);
    setTimeout(() => setIsProcessing(false), 2500);
  };

  const getBackgroundStyle = () => {
    if (backgroundType === 'solid') {
      return { backgroundColor: selectedColor };
    }
    if (backgroundType === 'gradient') {
      return { background: selectedGradient };
    }
    if (backgroundType === 'scene') {
      return { backgroundImage: `url(${selectedScene})`, backgroundSize: 'cover' };
    }
    return { backgroundColor: '#f3f4f6' };
  };

  return (
    <main data-testid="unified-workspace-main" className="flex-1 flex flex-col bg-[#0d0d0d]">
      {/* 工具栏 */}
      <div className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg text-white">换背景</h2>
          <p className="text-sm text-gray-400 mt-0.5">
            一键更换图片背景，支持纯色、渐变、场景背景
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
                  应用背景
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
            {/* 背景类型选择 */}
            <div className="mb-6 p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-300">背景类型</span>
              </div>
              <div className="grid grid-cols-4 gap-3 mb-4">
                {[
                  { type: 'solid' as const, label: '纯色', icon: Palette },
                  { type: 'gradient' as const, label: '渐变', icon: Palette },
                  { type: 'scene' as const, label: '场景', icon: ImageIcon },
                  { type: 'image' as const, label: '自定义', icon: Upload },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      onClick={() => setBackgroundType(item.type)}
                      className={`py-3 rounded-lg text-sm transition-all flex items-center justify-center gap-2 ${
                        backgroundType === item.type
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                          : 'bg-[#2a2a2a] text-gray-400 hover:bg-[#333]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* 纯色选择 */}
              {backgroundType === 'solid' && (
                <div>
                  <span className="text-xs text-gray-400 mb-2 block">选择颜色</span>
                  <div className="grid grid-cols-8 gap-2">
                    {solidColors.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => setSelectedColor(color.value)}
                        className={`aspect-square rounded-lg transition-all ${
                          selectedColor === color.value
                            ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-[#1a1a1a] scale-110'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      />
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedColor}
                      onChange={(e) => setSelectedColor(e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer"
                    />
                    <span className="text-xs text-gray-400">自定义颜色</span>
                  </div>
                </div>
              )}

              {/* 渐变选择 */}
              {backgroundType === 'gradient' && (
                <div>
                  <span className="text-xs text-gray-400 mb-2 block">选择渐变</span>
                  <div className="grid grid-cols-4 gap-3">
                    {gradientPresets.map((gradient) => (
                      <button
                        key={gradient.name}
                        onClick={() => setSelectedGradient(gradient.value)}
                        className={`aspect-[2/1] rounded-lg transition-all ${
                          selectedGradient === gradient.value
                            ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-[#1a1a1a] scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={{ background: gradient.value }}
                        title={gradient.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* 场景背景选择 */}
              {backgroundType === 'scene' && (
                <div>
                  <span className="text-xs text-gray-400 mb-2 block">选择场景</span>
                  <div className="grid grid-cols-4 gap-3">
                    {sceneBackgrounds.map((scene) => (
                      <button
                        key={scene.name}
                        onClick={() => setSelectedScene(scene.url)}
                        className={`aspect-[4/3] rounded-lg overflow-hidden transition-all ${
                          selectedScene === scene.url
                            ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-[#1a1a1a]'
                            : 'hover:scale-105'
                        }`}
                      >
                        <ImageWithFallback
                          src={scene.url}
                          alt={scene.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                          <span className="text-xs text-white">{scene.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 自定义图片 */}
              {backgroundType === 'image' && (
                <div className="text-center py-8">
                  <button className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center gap-2 mx-auto">
                    <Upload className="w-4 h-4" />
                    上传背景图片
                  </button>
                  <p className="text-xs text-gray-400 mt-2">支持 JPG, PNG 格式</p>
                </div>
              )}
            </div>

            {/* 图片对比区域 */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">原图</span>
                  <span className="text-xs text-gray-500">1920 × 1080</span>
                </div>
                <div className="aspect-[4/3] bg-gradient-to-br from-gray-900 to-gray-800 rounded-lg overflow-hidden border border-white/10">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80"
                    alt="Original"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">换背景后</span>
                  {isProcessing ? (
                    <span className="text-xs text-yellow-400 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      处理中...
                    </span>
                  ) : (
                    <span className="text-xs text-blue-400">预览效果</span>
                  )}
                </div>
                <div
                  className="aspect-[4/3] rounded-lg overflow-hidden border-2 border-blue-500/30 relative flex items-center justify-center"
                  style={getBackgroundStyle()}
                >
                  {isProcessing ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
                      <div className="text-center">
                        <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-2" />
                        <p className="text-sm text-gray-300">AI正在处理...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="relative z-0 w-4/5 h-4/5">
                      <ImageWithFallback
                        src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80"
                        alt="Product"
                        className="w-full h-full object-contain drop-shadow-2xl"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 高级设置提示 */}
            <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-400 text-xs">💡</span>
                </div>
                <div className="flex-1">
                  <p className="text-sm text-blue-400 mb-1">智能优化功能</p>
                  <p className="text-xs text-gray-400">
                    AI会自动为主体添加阴影和光照效果，使其与新背景更加融合自然
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
