import { Upload, Download, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { RemoveBackgroundTool } from './tools/RemoveBackgroundTool';
import { ImageUpscaleTool } from './tools/ImageUpscaleTool';
import { MagicEraserTool } from './tools/MagicEraserTool';
import { ChangeBackgroundTool } from './tools/ChangeBackgroundTool';
import { APIIntegrationGuide } from './APIIntegrationGuide';

interface WorkspaceProps {
  toolId: string;
}

export function Workspace({ toolId }: WorkspaceProps) {
  // 根据toolId渲染对应的工具组件
  if (toolId === 'remove-bg') {
    return <RemoveBackgroundTool />;
  }
  
  if (toolId === 'upscale') {
    return <ImageUpscaleTool />;
  }
  
  if (toolId === 'magic-eraser') {
    return <MagicEraserTool />;
  }
  
  if (toolId === 'change-bg') {
    return <ChangeBackgroundTool />;
  }

  // 设置页面 - 显示API集成指南
  if (toolId === 'settings') {
    return (
      <div className="flex-1 flex flex-col bg-[#0d0d0d] overflow-y-auto">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="text-lg text-white">设置与API集成</h2>
          <p className="text-sm text-gray-400 mt-0.5">查看如何集成字节跳动视觉AI服务</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          <APIIntegrationGuide />
        </div>
      </div>
    );
  }

  // 默认首页
  return (
    <div className="flex-1 flex flex-col bg-[#0d0d0d]">
      <div className="border-b border-white/10 px-6 py-4">
        <h2 className="text-lg text-white">欢迎使用图片AI工具平台</h2>
        <p className="text-sm text-gray-400 mt-0.5">请从左侧选择需要使用的工具</p>
      </div>
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-2xl text-center">
          <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
            <span className="text-4xl">🎨</span>
          </div>
          <h3 className="text-2xl text-white mb-4">开始你的创作之旅</h3>
          <p className="text-gray-400 mb-8">
            我们提供专业的AI图像处理工具，包括背景移除、图像放大、魔法橡皮擦和换背景功能
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="text-3xl mb-2">✂️</div>
              <div className="text-sm text-white mb-1">背景移除</div>
              <div className="text-xs text-gray-400">智能抠图</div>
            </div>
            <div className="p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="text-3xl mb-2">🔍</div>
              <div className="text-sm text-white mb-1">图像放大</div>
              <div className="text-xs text-gray-400">AI超清</div>
            </div>
            <div className="p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="text-3xl mb-2">🧹</div>
              <div className="text-sm text-white mb-1">魔法橡皮擦</div>
              <div className="text-xs text-gray-400">智能消除</div>
            </div>
            <div className="p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="text-3xl mb-2">🖼️</div>
              <div className="text-sm text-white mb-1">换背景</div>
              <div className="text-xs text-gray-400">一键替换</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}