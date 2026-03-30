import type { Locale, ToolWorkbenchContent } from "@/types/marketing";

const sharedImage = "/favicon.ico";

function buildToolPath(slug: string): string {
  return `/tools/${slug}`;
}

function buildEnTool(
  slug: string,
  category: string,
  title: string,
  description: string,
  supportingPoints: string[],
  previewTags: string[],
  faqItems: ToolWorkbenchContent["faq"]["items"],
  relatedSlugs: string[],
): ToolWorkbenchContent {
  return {
    seo: {
      title: `${title} | Image AI Workbench`,
      description,
      keywords: [title.toLowerCase(), "image ai", "workspace", category.toLowerCase()],
      path: buildToolPath(slug),
      image: sharedImage,
    },
    breadcrumbLabel: title,
    card: {
      eyebrow: category,
      title,
      description,
      ctaLabel: "Open workspace",
      tags: previewTags,
    },
    hero: {
      eyebrow: `${title.toUpperCase()} TOOL`,
      title,
      description,
      primaryCta: { label: "Start now", href: `${buildToolPath(slug)}#workspace` },
      secondaryCta: { label: "All tools", href: "/tools" },
      supportingPoints,
      previewEyebrow: "Preview",
      previewTitle: `${title} inside a calmer V0-style workbench`,
      previewDescription: "The page stays short above the fold, then moves straight into the real upload-and-result workflow.",
      previewTags,
    },
    workspace: {
      eyebrow: "Live Workspace",
      title: `Run ${title.toLowerCase()} inside a focused upload and review flow`,
      description: "Keep the controls narrow so the output comparison remains the center of the page.",
    },
    faq: {
      eyebrow: "FAQ",
      title: `Before you run ${title.toLowerCase()}`,
      description: "Short answers are more useful than a long landing page when the workbench is one scroll away.",
      items: faqItems,
    },
    relatedTools: {
      eyebrow: "Related Tools",
      title: "Continue the image workflow with another focused step",
      description: "Most image jobs move from cleanup to enhancement or scene work, not into a giant all-in-one editor.",
      cta: { label: "View all tools", href: "/tools" },
      slugs: relatedSlugs,
    },
  };
}

function buildZhTool(
  slug: string,
  category: string,
  title: string,
  description: string,
  supportingPoints: string[],
  previewTags: string[],
  faqItems: ToolWorkbenchContent["faq"]["items"],
  relatedSlugs: string[],
): ToolWorkbenchContent {
  return {
    seo: {
      title: `${title} | 图片 AI 工作台`,
      description,
      keywords: [title, "图片AI", "工作台", category],
      path: buildToolPath(slug),
      image: sharedImage,
    },
    breadcrumbLabel: title,
    card: {
      eyebrow: category,
      title,
      description,
      ctaLabel: "打开工作台",
      tags: previewTags,
    },
    hero: {
      eyebrow: `${title} 工具`,
      title,
      description,
      primaryCta: { label: "立即开始", href: `${buildToolPath(slug)}#workspace` },
      secondaryCta: { label: "全部工具", href: "/tools" },
      supportingPoints,
      previewEyebrow: "预览",
      previewTitle: `${title} 放进更安静的 V0 风格工作台里`,
      previewDescription: "首屏只负责建立结果预期，下面一屏直接进入真实上传与结果流程。",
      previewTags,
    },
    workspace: {
      eyebrow: "实时工作区",
      title: `${title} 使用聚焦型上传与结果工作流完成`,
      description: "控制项尽量克制，让结果对比始终成为页面中心。",
    },
    faq: {
      eyebrow: "常见问题",
      title: `在运行 ${title} 前，先看这几个关键点`,
      description: "当真正的工作台就在下一屏时，短答案比长营销页更有用。",
      items: faqItems,
    },
    relatedTools: {
      eyebrow: "相关工具",
      title: "继续下一步图片处理流程",
      description: "多数任务会从清理进入增强，或从主体处理进入场景重设，而不是走向一个庞杂编辑器。",
      cta: { label: "查看全部工具", href: "/tools" },
      slugs: relatedSlugs,
    },
  };
}

const baseImageToolContent = {
  en: {
    "background-remover": buildEnTool(
      "background-remover",
      "Clean Up",
      "Background Remover",
      "Remove the background and keep the subject ready for ecommerce cards, transparent exports, and cleaner brand assets.",
      ["Fast transparent exports", "Clean product edges", "Short review loop"],
      ["Transparent PNG", "Catalog", "Portraits"],
      [
        {
          question: "What images work best?",
          answer: "Products, portraits, and clear foreground subjects usually give the cleanest cutout edges.",
        },
        {
          question: "Can I export a transparent result?",
          answer: "Yes. The flow is built around transparent-background output and quick download.",
        },
        {
          question: "Do I need to sign in first?",
          answer: "Browsing is public. Sign-in is required only when you want to run the tool.",
        },
      ],
      ["image-upscaler", "change-background", "magic-eraser"],
    ),
    "image-upscaler": buildEnTool(
      "image-upscaler",
      "Enhance",
      "Image Upscaler",
      "Recover cleaner detail from softer or compressed images before they return to a product page, campaign, or archive.",
      ["2x and 4x options", "Sharper texture", "Output-first review"],
      ["2x", "4x", "Sharper detail"],
      [
        {
          question: "Which images are a strong fit?",
          answer: "Low-resolution product photos, compressed portraits, and archive visuals are the best place to start.",
        },
        {
          question: "Can I choose the scale?",
          answer: "Yes. The current workbench keeps the choice narrow with 2x and 4x presets.",
        },
        {
          question: "Will I still see execution details?",
          answer: "Yes. Latency, provider, and usage stay attached to the result area.",
        },
      ],
      ["background-remover", "change-background", "watermark-remover"],
    ),
    "magic-eraser": buildEnTool(
      "magic-eraser",
      "Clean Up",
      "Magic Eraser",
      "Remove distractions, repair a local area, and keep the image focused on the subject instead of the clutter.",
      ["Prompt-guided cleanup", "Scene-aware repair", "Fast comparison"],
      ["Object removal", "Repair", "Cleanup"],
      [
        {
          question: "Do I need to write a prompt?",
          answer: "Yes. A short removal instruction helps the model rebuild the repaired area more naturally.",
        },
        {
          question: "Is it best for large edits?",
          answer: "It works best for local cleanup and moderate repairs rather than full-scene reconstruction.",
        },
        {
          question: "Can I compare input and output quickly?",
          answer: "Yes. The workbench keeps the uploaded image and the cleaned result close together.",
        },
      ],
      ["background-remover", "image-upscaler", "change-background"],
    ),
    "change-background": buildEnTool(
      "change-background",
      "Restage",
      "Change Background",
      "Place the subject into a cleaner studio, lifestyle, or campaign scene without turning the page into a full editor.",
      ["Studio presets", "Prompt-friendly", "Scene review"],
      ["Studio", "Lifestyle", "Brand scene"],
      [
        {
          question: "What kind of prompt should I use?",
          answer: "Describe the scene, lighting, and mood in plain language. Short, specific prompts usually work best.",
        },
        {
          question: "Can I start without a prompt?",
          answer: "Yes. You can begin with a scene preset and add direction only when you need it.",
        },
        {
          question: "Is this good for ecommerce?",
          answer: "Yes. Product shots and brand visuals are the strongest fit for this workflow.",
        },
      ],
      ["background-remover", "image-upscaler", "magic-eraser"],
    ),
    "watermark-remover": buildEnTool(
      "watermark-remover",
      "Clean Up",
      "Watermark Remover",
      "Review whether a watermarked image can still be cleaned up and reused before it is discarded from the workflow.",
      ["Overlay cleanup", "Quick review", "Reuse decision"],
      ["Text mark", "Logo", "Overlay"],
      [
        {
          question: "What kind of watermarks are a fit?",
          answer: "Corner logos, light text marks, and moderate overlays are the most realistic use cases.",
        },
        {
          question: "Is this guaranteed to be invisible?",
          answer: "No. Treat it as a careful cleanup and review step rather than a perfect one-click promise.",
        },
        {
          question: "Why keep this tool narrow?",
          answer: "A realistic scope builds more trust than overselling difficult cleanup work.",
        },
      ],
      ["magic-eraser", "image-upscaler", "background-remover"],
    ),
  },
  "zh-CN": {
    "background-remover": buildZhTool(
      "background-remover",
      "Clean Up",
      "背景移除",
      "快速移除背景，让主体更适合商品卡片、透明导出与更干净的品牌素材。",
      ["透明导出更快", "商品边缘更干净", "结果判断更短"],
      ["透明 PNG", "商品图", "人像"],
      [
        {
          question: "什么类型的图片最适合？",
          answer: "商品图、人像和主体清晰的前景图片通常最容易得到干净边缘。",
        },
        {
          question: "可以导出透明背景吗？",
          answer: "可以，这条流程就是围绕透明背景导出和快速下载设计的。",
        },
        {
          question: "必须先登录吗？",
          answer: "浏览页面不需要，真正运行工具时才需要登录。",
        },
      ],
      ["image-upscaler", "change-background", "magic-eraser"],
    ),
    "image-upscaler": buildZhTool(
      "image-upscaler",
      "Enhance",
      "图像放大",
      "把偏糊或压缩过的图片恢复出更清晰的细节，再重新投入商品页、投放页或素材库。",
      ["2 倍和 4 倍", "纹理更清晰", "结果优先"],
      ["2x", "4x", "更清晰"],
      [
        {
          question: "哪类图片最适合先试？",
          answer: "低清商品图、压缩过的人像和历史素材是最合适的起点。",
        },
        {
          question: "可以选择倍率吗？",
          answer: "可以。当前工作台只保留 2 倍和 4 倍两个聚焦预设。",
        },
        {
          question: "还会显示执行信息吗？",
          answer: "会，耗时、供应商和用量信息仍然保留在结果区。",
        },
      ],
      ["background-remover", "change-background", "watermark-remover"],
    ),
    "magic-eraser": buildZhTool(
      "magic-eraser",
      "Clean Up",
      "魔法橡皮擦",
      "移除干扰物并修补局部区域，让画面重新回到主体本身，而不是被杂物打断。",
      ["提示词辅助清理", "局部修补", "快速对比"],
      ["物体移除", "修补", "清理"],
      [
        {
          question: "一定要写提示词吗？",
          answer: "是的。简短描述要移除的内容，会更容易得到自然的修补结果。",
        },
        {
          question: "适合大面积改动吗？",
          answer: "它更适合局部清理和中等规模修补，而不是整张图的大重构。",
        },
        {
          question: "可以快速看前后对比吗？",
          answer: "可以，上传图与修复结果会保持在相邻区域。",
        },
      ],
      ["background-remover", "image-upscaler", "change-background"],
    ),
    "change-background": buildZhTool(
      "change-background",
      "Restage",
      "换背景",
      "把主体放进更干净的影棚、生活方式或品牌场景中，而不是把页面做成庞杂编辑器。",
      ["影棚预设", "提示词友好", "场景对比"],
      ["影棚", "生活方式", "品牌场景"],
      [
        {
          question: "背景提示词怎么写更合适？",
          answer: "直接描述场景、光线和氛围即可，越短越具体通常越稳。",
        },
        {
          question: "可以不写提示词直接开始吗？",
          answer: "可以。先用场景预设，只有在需要更明确方向时再补充提示词。",
        },
        {
          question: "它适合电商商品图吗？",
          answer: "很适合。商品图和品牌展示图通常是这条流程最强的适配场景。",
        },
      ],
      ["background-remover", "image-upscaler", "magic-eraser"],
    ),
    "watermark-remover": buildZhTool(
      "watermark-remover",
      "Clean Up",
      "去水印",
      "在丢弃图片之前，先判断带水印图片是否还有清理和复用价值。",
      ["覆盖层清理", "快速评估", "复用判断"],
      ["文字水印", "Logo", "覆盖层"],
      [
        {
          question: "什么类型的水印更适合处理？",
          answer: "角落 Logo、浅色文字水印和中等强度覆盖层更接近真实可用场景。",
        },
        {
          question: "能保证完全无痕吗？",
          answer: "不能。它更适合作为审慎清理和复用评估步骤，而不是夸张的一键承诺。",
        },
        {
          question: "为什么要把功能边界说清楚？",
          answer: "对困难任务保持真实预期，反而更容易建立用户信任。",
        },
      ],
      ["magic-eraser", "image-upscaler", "background-remover"],
    ),
  },
} satisfies Record<"en" | "zh-CN", Record<string, ToolWorkbenchContent>>;

/**
 * 首批四语上线策略：
 * 1. `fr/es` 先复用英文结构化文案作为机翻前的稳定底稿，保证路由与页面可用。
 * 2. 后续可以在不改调用方的前提下，把 `fr/es` 替换成完整校对文案。
 */
export const imageToolContent: Record<Locale, Record<string, ToolWorkbenchContent>> = {
  ...baseImageToolContent,
  fr: baseImageToolContent.en,
  es: baseImageToolContent.en,
};
