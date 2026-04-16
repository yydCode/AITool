import { Upload, Download, RefreshCw, Undo, Redo, Eraser } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { ImageWithFallback } from '../figma/ImageWithFallback';

export function MagicEraserTool() {
  const [hasImage, setHasImage] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [brushSize, setBrushSize] = useState(30);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (hasImage && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.6)';
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, [hasImage, brushSize]);

  const handleUpload = () => {
    setHasImage(true);
    // 设置画布大小
    setTimeout(() => {
      if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        setCanvasSize({ width: rect.width, height: rect.height });
        canvasRef.current.width = rect.width;
        canvasRef.current.height = rect.height;
      }
    }, 100);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) {
      const rect = canvas.getBoundingClientRect();
      ctx.beginPath();
      ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) {
      const rect = canvas.getBoundingClientRect();
      ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
      ctx.stroke();
    }
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  const handleProcess = () => {
    setIsProcessing(true);
    setTimeout(() => setIsProcessing(false), 2500);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0d0d0d]">
      {/* 工具栏 */}
      <div className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg text-white">魔法橡皮擦</h2>
          <p className="text-sm text-gray-400 mt-0.5">
            涂抹需要移除的区域，AI智能填充周围内容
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
                  <Eraser className="w-4 h-4" />
                  开始消除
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
            {/* 工具控制条 */}
            <div className="mb-4 p-4 bg-white/5 rounded-lg border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-400">画笔大小:</span>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-32 accent-blue-500"
                  />
                  <span className="text-sm text-white w-12">{brushSize}px</span>
                </div>
                <div className="h-6 w-px bg-white/20"></div>
                <button
                  onClick={handleClear}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/15 rounded-lg text-sm text-gray-300 transition-colors"
                >
                  清除涂抹
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 bg-white/10 hover:bg-white/15 rounded-lg transition-colors">
                  <Undo className="w-4 h-4 text-gray-300" />
                </button>
                <button className="p-2 bg-white/10 hover:bg-white/15 rounded-lg transition-colors">
                  <Redo className="w-4 h-4 text-gray-300" />
                </button>
              </div>
            </div>

            {/* 提示信息 */}
            <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                <Eraser className="w-3 h-3 text-blue-400" />
              </div>
              <p className="text-sm text-blue-400">
                在图片上涂抹需要移除的区域，涂抹区域会以蓝色高亮显示
              </p>
            </div>

            {/* 图片编辑区域 */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">编辑区域</span>
                  <span className="text-xs text-gray-500">在图片上涂抹</span>
                </div>
                <div className="aspect-[4/3] bg-gradient-to-br from-gray-900 to-gray-800 rounded-lg overflow-hidden border-2 border-blue-500/30 relative">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=800&q=80"
                    alt="Original"
                    className="w-full h-full object-cover"
                  />
                  <canvas
                    ref={canvasRef}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    className="absolute inset-0 cursor-crosshair"
                    style={{ touchAction: 'none' }}
                  />
                </div>
                <div className="mt-2 p-2 bg-white/5 rounded text-xs text-gray-400 text-center">
                  使用鼠标涂抹要消除的物体或区域
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">处理结果</span>
                  {isProcessing ? (
                    <span className="text-xs text-yellow-400 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      AI处理中...
                    </span>
                  ) : (
                    <span className="text-xs text-green-400">等待处理</span>
                  )}
                </div>
                <div className="aspect-[4/3] bg-gradient-to-br from-purple-900/20 to-blue-900/20 rounded-lg overflow-hidden border border-white/10 relative">
                  {isProcessing ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                      <div className="text-center">
                        <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-2" />
                        <p className="text-sm text-gray-300">AI正在智能填充...</p>
                        <div className="mt-3 w-48 h-1.5 bg-white/10 rounded-full overflow-hidden mx-auto">
                          <div className="h-full bg-blue-500 rounded-full animate-pulse w-3/4"></div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <ImageWithFallback
                        src="https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=800&q=80"
                        alt="Result"
                        className="w-full h-full object-cover opacity-50"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center">
                          <Eraser className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                          <p className="text-sm text-gray-400">点击"开始消除"查看结果</p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
