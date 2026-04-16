import { Code, ExternalLink, AlertCircle } from 'lucide-react';

export function APIIntegrationGuide() {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <h2 className="text-2xl text-white mb-2">字节跳动AI服务集成指南</h2>
        <p className="text-gray-400">
          本平台使用字节跳动火山引擎视觉AI服务实现图像处理功能
        </p>
      </div>

      {/* API密钥配置提示 */}
      <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-yellow-400 mb-2">
              重要提示：本演示使用模拟数据，实际部署需要配置API密钥
            </p>
            <p className="text-xs text-gray-400">
              请在环境变量中配置 VITE_VOLCENGINE_ACCESS_KEY 和 VITE_VOLCENGINE_SECRET_KEY
            </p>
          </div>
        </div>
      </div>

      {/* 功能映射 */}
      <div className="space-y-6">
        <div className="bg-white/5 border border-white/10 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <span className="text-xl">✂️</span>
            </div>
            <div>
              <h3 className="text-white">背景移除（抠图）</h3>
              <p className="text-xs text-gray-400">Background Removal / Matting</p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="p-3 bg-black/30 rounded border border-white/10">
              <p className="text-gray-400 mb-1">API服务:</p>
              <code className="text-blue-400">
                火山引擎 - 通用抠图 (General Segmentation)
              </code>
            </div>
            <div className="text-gray-400 text-xs space-y-1">
              <p>• 支持人像、商品、动物等多场景识别</p>
              <p>• 高精度边缘检测和羽化处理</p>
              <p>• 自动保留头发、透明物体等细节</p>
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <span className="text-xl">🔍</span>
            </div>
            <div>
              <h3 className="text-white">图像放大（提高画质）</h3>
              <p className="text-xs text-gray-400">Image Super Resolution</p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="p-3 bg-black/30 rounded border border-white/10">
              <p className="text-gray-400 mb-1">API服务:</p>
              <code className="text-blue-400">
                火山引擎 - 图像超分辨率 (Image Enhancement)
              </code>
            </div>
            <div className="text-gray-400 text-xs space-y-1">
              <p>• AI深度学习超分辨率算法</p>
              <p>• 支持2x-8x倍数放大</p>
              <p>• 智能降噪和细节增强</p>
              <p>• 针对不同内容类型优化（照片/插画/艺术）</p>
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <span className="text-xl">🧹</span>
            </div>
            <div>
              <h3 className="text-white">魔法橡皮擦（局部消除）</h3>
              <p className="text-xs text-gray-400">Object Removal / Inpainting</p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="p-3 bg-black/30 rounded border border-white/10">
              <p className="text-gray-400 mb-1">API服务:</p>
              <code className="text-blue-400">
                火山引擎 - 智能擦除 (Content-Aware Fill)
              </code>
            </div>
            <div className="text-gray-400 text-xs space-y-1">
              <p>• 基于用户涂抹区域的智能填充</p>
              <p>• 内容感知算法自动补全背景</p>
              <p>• 支持复杂纹理和结构修复</p>
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <span className="text-xl">🖼️</span>
            </div>
            <div>
              <h3 className="text-white">换背景</h3>
              <p className="text-xs text-gray-400">Background Replacement</p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="p-3 bg-black/30 rounded border border-white/10">
              <p className="text-gray-400 mb-1">API服务:</p>
              <code className="text-blue-400">
                火山引擎 - 背景替换 (Background Generation)
              </code>
            </div>
            <div className="text-gray-400 text-xs space-y-1">
              <p>• 先进行主体分割，再合成新背景</p>
              <p>• 自动调整光照和色彩匹配</p>
              <p>• 智能生成阴影和反射效果</p>
              <p>• 支持纯色、渐变、图片、AI生成等多种背景</p>
            </div>
          </div>
        </div>
      </div>

      {/* 集成代码示例 */}
      <div className="mt-6 bg-black/40 border border-white/10 rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Code className="w-4 h-4 text-blue-400" />
            <h3 className="text-white text-sm">API调用示例</h3>
          </div>
        </div>
        <pre className="text-xs text-gray-300 overflow-x-auto">
          <code>{`// 背景移除 API 示例
const removeBackground = async (imageFile) => {
  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('type', 'general'); // general, human, product, animal
  
  const response = await fetch('YOUR_API_ENDPOINT/remove-bg', {
    method: 'POST',
    headers: {
      'X-API-Key': process.env.VITE_VOLCENGINE_ACCESS_KEY,
    },
    body: formData
  });
  
  return await response.blob();
};

// 图像放大 API 示例
const upscaleImage = async (imageFile, scale = 4) => {
  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('scale', scale); // 2, 4, 6, 8
  formData.append('model', 'photo'); // photo, anime, art
  
  const response = await fetch('YOUR_API_ENDPOINT/upscale', {
    method: 'POST',
    headers: {
      'X-API-Key': process.env.VITE_VOLCENGINE_ACCESS_KEY,
    },
    body: formData
  });
  
  return await response.blob();
};`}</code>
        </pre>
      </div>

      {/* 相关链接 */}
      <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
        <h3 className="text-white text-sm mb-3">相关资源</h3>
        <div className="space-y-2">
          <a
            href="https://www.volcengine.com/product/cv"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            火山引擎视觉AI服务
          </a>
          <a
            href="https://www.volcengine.com/docs/6790/1108452"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            API文档中心
          </a>
        </div>
      </div>
    </div>
  );
}
