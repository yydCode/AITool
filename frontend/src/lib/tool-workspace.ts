import type { Locale } from "@/types/marketing";

export interface ToolWorkspaceOption {
  key: string;
  label: string;
  defaultValue: string;
  choices: Array<{
    value: string;
    label: string;
  }>;
}

export interface ToolWorkspaceCopy {
  fileLabel: string;
  fileHint: string;
  promptLabel?: string;
  promptPlaceholder?: string;
  promptHint?: string;
  option?: ToolWorkspaceOption;
  resultTitle: string;
  resultEmpty: string;
  compareTitle: string;
  downloadLabel: string;
}

const toolWorkspaceCopyMap: Record<Locale, Record<string, ToolWorkspaceCopy>> = {
  en: {
    "background-remover": {
      fileLabel: "Upload the image to isolate",
      fileHint: "Best for products, portraits, and assets that need subject isolation or a clean studio-white background.",
      option: {
        key: "output_format",
        label: "Output format",
        defaultValue: "png",
        choices: [
          { value: "png", label: "PNG" },
          { value: "webp", label: "WebP" },
        ],
      },
      resultTitle: "Isolated subject result",
      resultEmpty: "The isolated subject or white-background studio version will appear here after execution.",
      compareTitle: "Before and after",
      downloadLabel: "Download isolated result",
    },
    "image-upscaler": {
      fileLabel: "Upload the image to upscale",
      fileHint: "Best for low-res product shots, compressed portraits, and campaign images that need detail recovery.",
      option: {
        key: "scale",
        label: "Upscale factor",
        defaultValue: "2",
        choices: [
          { value: "2", label: "2x" },
          { value: "4", label: "4x" },
        ],
      },
      resultTitle: "Upscaled result",
      resultEmpty: "The enhanced high-resolution image will appear here after execution.",
      compareTitle: "Clarity comparison",
      downloadLabel: "Download HD image",
    },
    "magic-eraser": {
      fileLabel: "Upload the image to clean up",
      fileHint: "After upload, use brush or box selection to lock the erase area, then describe the target to remove while keeping the rest of the image unchanged.",
      promptLabel: "Removal instruction",
      promptPlaceholder: "Example: remove the person in white on the left; if a brush or box mask is already set, only edit that selected region and keep the other people, table, background, lighting, and framing unchanged.",
      promptHint: "Use a box for the rough area first, then refine edges with the brush. In the prompt, still describe the target position and that everything else must remain unchanged.",
      resultTitle: "Localized removal result",
      resultEmpty: "The localized result will appear here after execution with the rest of the image kept as close to the original as possible.",
      compareTitle: "Localized removal before and after",
      downloadLabel: "Download localized result",
    },
    "change-background": {
      fileLabel: "Upload the subject image",
      fileHint: "Best for products, portraits, and branded visuals that need a new environment.",
      promptLabel: "Background prompt",
      promptPlaceholder: "Example: a bright premium studio backdrop with soft shadows for ecommerce product shots.",
      promptHint: "Describe the scene, lighting, and mood directly, or start from a preset style.",
      option: {
        key: "background_style",
        label: "Background style",
        defaultValue: "studio",
        choices: [
          { value: "studio", label: "Studio" },
          { value: "lifestyle", label: "Lifestyle" },
          { value: "outdoor", label: "Outdoor" },
        ],
      },
      resultTitle: "Background swap result",
      resultEmpty: "The new background version will appear here after execution.",
      compareTitle: "Background swap before and after",
      downloadLabel: "Download new background",
    },
    "watermark-remover": {
      fileLabel: "Upload the watermarked image",
      fileHint: "Best for corner logos, text watermarks, and translucent overlays.",
      resultTitle: "Watermark-free result",
      resultEmpty: "The cleaned image will appear here after execution.",
      compareTitle: "Watermark removal before and after",
      downloadLabel: "Download cleaned image",
    },
    default: {
      fileLabel: "Upload image",
      fileHint: "Upload an image to start.",
      promptLabel: "Prompt",
      promptPlaceholder: "Describe the result you want.",
      promptHint: "Include subject, style, and constraints for better results.",
      resultTitle: "Result",
      resultEmpty: "The image result will appear here after execution.",
      compareTitle: "Comparison",
      downloadLabel: "Download image",
    },
  },
  "zh-CN": {
    "background-remover": {
      fileLabel: "上传待抠图图片",
      fileHint: "适合商品图、人像和需要主体隔离或白底电商图的素材。",
      option: {
        key: "output_format",
        label: "导出格式",
        defaultValue: "png",
        choices: [
          { value: "png", label: "PNG" },
          { value: "webp", label: "WebP" },
        ],
      },
      resultTitle: "主体隔离结果",
      resultEmpty: "执行后会在这里显示主体隔离或白底影棚化结果图。",
      compareTitle: "原图与结果",
      downloadLabel: "下载隔离结果",
    },
    "image-upscaler": {
      fileLabel: "上传待放大图片",
      fileHint: "更适合低清商品图、压缩人像和细节不足的营销素材。",
      option: {
        key: "scale",
        label: "放大倍率",
        defaultValue: "2",
        choices: [
          { value: "2", label: "2 倍" },
          { value: "4", label: "4 倍" },
        ],
      },
      resultTitle: "放大结果",
      resultEmpty: "执行后会在这里显示高清结果图。",
      compareTitle: "清晰度对比",
      downloadLabel: "下载高清图",
    },
    "magic-eraser": {
      fileLabel: "上传需要消除元素的图片",
      fileHint: "上传后可通过涂抹或框选锁定消除范围，再用提示词说明要移除的目标，并约束其他区域保持原图不变。",
      promptLabel: "移除说明",
      promptPlaceholder: "例如：移除画面左侧穿白色衣服的人；如果已做涂抹或框选，只处理选区内目标，其他人物、桌面、背景、光线和构图保持不变。",
      promptHint: "建议先框出大致范围，再用涂抹补齐细节边缘；提示词里继续写清目标位置、外观和“其他区域保持原图不变”。",
      resultTitle: "局部移除结果",
      resultEmpty: "执行后会在这里显示只针对目标区域做处理、尽量保持原构图的结果图。",
      compareTitle: "局部移除前后",
      downloadLabel: "下载局部移除结果",
    },
    "change-background": {
      fileLabel: "上传主体图片",
      fileHint: "适合商品图、人像和需要换背景的品牌物料。",
      promptLabel: "背景描述",
      promptPlaceholder: "例如：明亮的高级工作室背景，柔和阴影，适合电商主图。",
      promptHint: "可以直接描述场景、灯光和风格，也可以先选一个预设方向。",
      option: {
        key: "background_style",
        label: "背景风格",
        defaultValue: "studio",
        choices: [
          { value: "studio", label: "影棚" },
          { value: "lifestyle", label: "生活方式" },
          { value: "outdoor", label: "户外" },
        ],
      },
      resultTitle: "换背景结果",
      resultEmpty: "执行后会在这里显示新的背景版本。",
      compareTitle: "换背景前后",
      downloadLabel: "下载新背景图",
    },
    "watermark-remover": {
      fileLabel: "上传带水印图片",
      fileHint: "适合角落 Logo、水印文字和半透明覆盖层。",
      resultTitle: "去水印结果",
      resultEmpty: "执行后会在这里显示去水印后的图片。",
      compareTitle: "去水印前后",
      downloadLabel: "下载结果图",
    },
    default: {
      fileLabel: "上传图片",
      fileHint: "上传一张图片开始执行。",
      promptLabel: "提示词",
      promptPlaceholder: "描述你想生成或编辑的结果。",
      promptHint: "建议写清主体、风格和约束。",
      resultTitle: "结果图",
      resultEmpty: "执行后会在这里显示图片结果。",
      compareTitle: "对比",
      downloadLabel: "下载图片",
    },
  },
};

/**
 * 工作区 copy 统一按 locale + tool slug 查表。
 *
 * 这样既保留当前强类型结构，也让未来新增语言时只需要补对应 catalog，
 * 不需要再回到组件或 helper 里写条件分支。
 */
export function getToolWorkspaceCopy(locale: Locale, slug: string): ToolWorkspaceCopy {
  const localeCopy = toolWorkspaceCopyMap[locale];
  return localeCopy[slug] ?? localeCopy.default;
}
