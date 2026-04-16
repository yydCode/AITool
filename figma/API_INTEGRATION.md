# 字节跳动AI视觉服务集成指南

本项目是一个图片AI工具平台，基于字节跳动火山引擎的视觉AI服务实现四大核心功能。

## 功能概述

### 1. 背景移除（抠图）
**API服务**: 火山引擎 - 通用抠图 (General Segmentation)

**功能特点**:
- 支持人像、商品、动物、车辆等多场景自动识别
- 高精度边缘检测和智能羽化处理
- 自动保留头发、透明物体等复杂细节
- 支持边缘柔和度、羽化程度等参数调节

**UI设计**:
- 对比视图：左右分屏显示原图和处理结果
- 单独视图：仅显示处理后的结果（透明背景格子底纹）
- 实时缩放和全屏预览功能

---

### 2. 图像放大（提高画质）
**API服务**: 火山引擎 - 图像超分辨率 (Image Enhancement)

**功能特点**:
- AI深度学习超分辨率算法
- 支持2x-8x倍数放大选择
- 智能降噪和细节增强
- 针对不同内容类型优化（真实照片/动漫插画/艺术作品）

**UI设计**:
- 放大倍数选择器（2x/4x/6x/8x）
- 实时显示目标尺寸预览
- 处理进度动画和预计时间提示
- 文件大小和画质对比展示

---

### 3. 魔法橡皮擦（局部消除）
**API服务**: 火山引擎 - 智能擦除 (Content-Aware Fill / Inpainting)

**功能特点**:
- 基于用户涂抹区域的智能识别
- 内容感知算法自动补全背景
- 支持复杂纹理和结构修复
- 可调节画笔大小和填充精度

**UI设计**:
- 交互式画布：用户可在图片上涂抹需要移除的区域
- 画笔工具栏：大小调节、撤销/重做功能
- 蓝色高亮显示涂抹区域
- 左侧编辑区，右侧实时预览处理结果

---

### 4. 换背景
**API服务**: 火山引擎 - 背景替换 (Background Generation)

**功能特点**:
- 先进行主体分割，再合成新背景
- 自动调整光照和色彩匹配
- 智能生成阴影和反射效果
- 支持纯色、渐变、图片、场景背景等多种类型

**UI设计**:
- 背景类型切换（纯色/渐变/场景/自定义图片）
- 纯色：8色快选 + 自定义颜色选择器
- 渐变：4种预设渐变模板
- 场景：工作室、自然、现代、简约等预设背景
- 参数调节：阴影强度、光照调整、主体缩放等

---

## API集成方案

### 环境变量配置

在项目根目录创建 `.env` 文件：

```env
# 火山引擎API密钥
VITE_VOLCENGINE_ACCESS_KEY=your_access_key_here
VITE_VOLCENGINE_SECRET_KEY=your_secret_key_here

# API端点（根据实际服务区域配置）
VITE_API_ENDPOINT=https://visual.volcengineapi.com
```

### API调用示例

#### 1. 背景移除

```typescript
// src/services/backgroundRemoval.ts
export async function removeBackground(
  imageFile: File,
  options: {
    type?: 'general' | 'human' | 'product' | 'animal';
    featherAmount?: number;
    edgeMode?: 'auto' | 'soft' | 'sharp';
  }
) {
  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('type', options.type || 'general');
  formData.append('feather', String(options.featherAmount || 30));
  formData.append('edge_mode', options.edgeMode || 'auto');

  const response = await fetch(`${import.meta.env.VITE_API_ENDPOINT}/remove-bg`, {
    method: 'POST',
    headers: {
      'X-Access-Key': import.meta.env.VITE_VOLCENGINE_ACCESS_KEY,
      'X-Secret-Key': import.meta.env.VITE_VOLCENGINE_SECRET_KEY,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Background removal failed');
  }

  return await response.blob();
}
```

#### 2. 图像放大

```typescript
// src/services/imageUpscale.ts
export async function upscaleImage(
  imageFile: File,
  options: {
    scale: 2 | 4 | 6 | 8;
    model?: 'photo' | 'anime' | 'art';
    denoise?: number;
    sharpen?: number;
  }
) {
  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('scale', String(options.scale));
  formData.append('model', options.model || 'photo');
  formData.append('denoise', String(options.denoise || 50));
  formData.append('sharpen', String(options.sharpen || 60));

  const response = await fetch(`${import.meta.env.VITE_API_ENDPOINT}/upscale`, {
    method: 'POST',
    headers: {
      'X-Access-Key': import.meta.env.VITE_VOLCENGINE_ACCESS_KEY,
      'X-Secret-Key': import.meta.env.VITE_VOLCENGINE_SECRET_KEY,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Image upscaling failed');
  }

  return await response.blob();
}
```

#### 3. 魔法橡皮擦

```typescript
// src/services/magicEraser.ts
export async function eraseObject(
  imageFile: File,
  maskData: Blob, // 用户涂抹的蒙版区域
  options: {
    fillMode?: 'smart' | 'content-aware' | 'surrounding';
    quality?: 'standard' | 'high' | 'ultra';
  }
) {
  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('mask', maskData);
  formData.append('fill_mode', options.fillMode || 'smart');
  formData.append('quality', options.quality || 'high');

  const response = await fetch(`${import.meta.env.VITE_API_ENDPOINT}/inpaint`, {
    method: 'POST',
    headers: {
      'X-Access-Key': import.meta.env.VITE_VOLCENGINE_ACCESS_KEY,
      'X-Secret-Key': import.meta.env.VITE_VOLCENGINE_SECRET_KEY,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Object removal failed');
  }

  return await response.blob();
}
```

#### 4. 换背景

```typescript
// src/services/changeBackground.ts
export async function changeBackground(
  imageFile: File,
  options: {
    backgroundType: 'solid' | 'gradient' | 'image';
    backgroundColor?: string;
    backgroundGradient?: string;
    backgroundImage?: File;
    shadowStrength?: number;
    lightAdjust?: number;
    subjectScale?: number;
  }
) {
  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('bg_type', options.backgroundType);
  
  if (options.backgroundColor) {
    formData.append('bg_color', options.backgroundColor);
  }
  if (options.backgroundGradient) {
    formData.append('bg_gradient', options.backgroundGradient);
  }
  if (options.backgroundImage) {
    formData.append('bg_image', options.backgroundImage);
  }
  
  formData.append('shadow_strength', String(options.shadowStrength || 40));
  formData.append('light_adjust', String(options.lightAdjust || 0));
  formData.append('subject_scale', String(options.subjectScale || 100));

  const response = await fetch(`${import.meta.env.VITE_API_ENDPOINT}/change-bg`, {
    method: 'POST',
    headers: {
      'X-Access-Key': import.meta.env.VITE_VOLCENGINE_ACCESS_KEY,
      'X-Secret-Key': import.meta.env.VITE_VOLCENGINE_SECRET_KEY,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Background change failed');
  }

  return await response.blob();
}
```

---

## 火山引擎官方文档

- **火山引擎视觉AI服务**: https://www.volcengine.com/product/cv
- **API文档中心**: https://www.volcengine.com/docs/6790/1108452
- **SDK下载**: https://www.volcengine.com/docs/6790/1108453

---

## 注意事项

1. **API密钥安全**: 
   - 不要将API密钥提交到代码仓库
   - 使用环境变量管理敏感信息
   - 生产环境建议通过后端服务器代理API调用

2. **费用控制**:
   - 建议实现积分系统或用量限制
   - 监控API调用次数和费用
   - 为用户提供清晰的定价说明

3. **错误处理**:
   - 实现完善的错误提示和重试机制
   - 处理网络超时和API限流情况
   - 提供友好的用户提示信息

4. **性能优化**:
   - 大文件上传前进行压缩
   - 实现图片尺寸限制（建议10MB以内）
   - 添加处理进度显示和取消功能

---

## 当前实现状态

✅ 完整的UI界面设计
✅ 4个核心功能的交互逻辑
✅ 参数面板和控制器
✅ 深色主题设计
⚠️ API集成使用模拟数据（需要配置真实API密钥）

要启用真实的API功能，请：
1. 注册火山引擎账号并开通视觉AI服务
2. 获取Access Key和Secret Key
3. 配置环境变量
4. 实现上述API调用函数
5. 在各工具组件中替换模拟数据
