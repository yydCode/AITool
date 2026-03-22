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

export function getToolWorkspaceCopy(locale: Locale, slug: string): ToolWorkspaceCopy {
  const zh = locale === "zh-CN";

  switch (slug) {
    case "background-remover":
      return {
        fileLabel: zh ? "上传待抠图图片" : "Upload the image to isolate",
        fileHint: zh ? "适合商品图、人像和需要透明背景的素材。" : "Best for products, portraits, and assets that need transparent backgrounds.",
        option: {
          key: "output_format",
          label: zh ? "导出格式" : "Output format",
          defaultValue: "png",
          choices: [
            { value: "png", label: "PNG" },
            { value: "webp", label: "WebP" },
          ],
        },
        resultTitle: zh ? "抠图结果" : "Cutout result",
        resultEmpty: zh ? "执行后会在这里显示透明背景结果图。" : "The transparent-background result will appear here after execution.",
        compareTitle: zh ? "原图与结果" : "Before and after",
        downloadLabel: zh ? "下载结果" : "Download result",
      };
    case "image-upscaler":
      return {
        fileLabel: zh ? "上传待放大图片" : "Upload the image to upscale",
        fileHint: zh ? "更适合低清商品图、压缩人像和细节不足的营销素材。" : "Best for low-res product shots, compressed portraits, and campaign images that need detail recovery.",
        option: {
          key: "scale",
          label: zh ? "放大倍率" : "Upscale factor",
          defaultValue: "2",
          choices: [
            { value: "2", label: zh ? "2 倍" : "2x" },
            { value: "4", label: zh ? "4 倍" : "4x" },
          ],
        },
        resultTitle: zh ? "放大结果" : "Upscaled result",
        resultEmpty: zh ? "执行后会在这里显示高清结果图。" : "The enhanced high-resolution image will appear here after execution.",
        compareTitle: zh ? "清晰度对比" : "Clarity comparison",
        downloadLabel: zh ? "下载高清图" : "Download HD image",
      };
    case "magic-eraser":
      return {
        fileLabel: zh ? "上传需要消除元素的图片" : "Upload the image to clean up",
        fileHint: zh ? "描述想要移除的物体、文字或局部杂物。" : "Describe the object, text, or distraction that should disappear.",
        promptLabel: zh ? "移除说明" : "Removal instruction",
        promptPlaceholder: zh ? "例如：移除桌面上的咖啡杯，补全桌面纹理。" : "Example: remove the coffee cup on the table and reconstruct the tabletop texture.",
        promptHint: zh ? "提示越具体，越容易得到自然的修补边缘。" : "The more specific the request, the easier it is to get natural edges and reconstruction.",
        resultTitle: zh ? "修复结果" : "Cleaned result",
        resultEmpty: zh ? "执行后会在这里显示局部消除后的图片。" : "The cleaned image will appear here after execution.",
        compareTitle: zh ? "局部修复前后" : "Cleanup before and after",
        downloadLabel: zh ? "下载修复图" : "Download cleaned image",
      };
    case "change-background":
      return {
        fileLabel: zh ? "上传主体图片" : "Upload the subject image",
        fileHint: zh ? "适合商品图、人像和需要换背景的品牌物料。" : "Best for products, portraits, and branded visuals that need a new environment.",
        promptLabel: zh ? "背景描述" : "Background prompt",
        promptPlaceholder: zh ? "例如：明亮的高级工作室背景，柔和阴影，适合电商主图。" : "Example: a bright premium studio backdrop with soft shadows for ecommerce product shots.",
        promptHint: zh ? "可以直接描述场景、灯光和风格，也可以先选一个预设方向。" : "Describe the scene, lighting, and mood directly, or start from a preset style.",
        option: {
          key: "background_style",
          label: zh ? "背景风格" : "Background style",
          defaultValue: "studio",
          choices: [
            { value: "studio", label: zh ? "影棚" : "Studio" },
            { value: "lifestyle", label: zh ? "生活方式" : "Lifestyle" },
            { value: "outdoor", label: zh ? "户外" : "Outdoor" },
          ],
        },
        resultTitle: zh ? "换背景结果" : "Background swap result",
        resultEmpty: zh ? "执行后会在这里显示新的背景版本。" : "The new background version will appear here after execution.",
        compareTitle: zh ? "换背景前后" : "Background swap before and after",
        downloadLabel: zh ? "下载新背景图" : "Download new background",
      };
    case "watermark-remover":
      return {
        fileLabel: zh ? "上传带水印图片" : "Upload the watermarked image",
        fileHint: zh ? "适合角落 Logo、水印文字和半透明覆盖层。" : "Best for corner logos, text watermarks, and translucent overlays.",
        resultTitle: zh ? "去水印结果" : "Watermark-free result",
        resultEmpty: zh ? "执行后会在这里显示去水印后的图片。" : "The cleaned image will appear here after execution.",
        compareTitle: zh ? "去水印前后" : "Watermark removal before and after",
        downloadLabel: zh ? "下载结果图" : "Download cleaned image",
      };
    default:
      return {
        fileLabel: zh ? "上传图片" : "Upload image",
        fileHint: zh ? "上传一张图片开始执行。" : "Upload an image to start.",
        promptLabel: zh ? "提示词" : "Prompt",
        promptPlaceholder: zh ? "描述你想生成或编辑的结果。" : "Describe the result you want.",
        promptHint: zh ? "建议写清主体、风格和约束。" : "Include subject, style, and constraints for better results.",
        resultTitle: zh ? "结果图" : "Result",
        resultEmpty: zh ? "执行后会在这里显示图片结果。" : "The image result will appear here after execution.",
        compareTitle: zh ? "对比" : "Comparison",
        downloadLabel: zh ? "下载图片" : "Download image",
      };
  }
}
