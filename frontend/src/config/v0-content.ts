import type { Locale, LocaleLink } from "@/types/marketing";

export type V0ToolSlug =
  | "background-remover"
  | "image-upscaler"
  | "magic-eraser"
  | "change-background"
  | "watermark-remover";

export interface V0FooterLinkItem {
  label: string;
  href?: string;
  external?: boolean;
}

export interface V0FooterColumn {
  title: string;
  links: V0FooterLinkItem[];
}

export interface V0BentoCard {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
}

export interface V0ExampleCard {
  tag: string;
  title: string;
  description: string;
}

export interface V0PricingPlan {
  name: string;
  description: string;
  price: {
    monthly: number;
    yearly: number;
    unit: string;
  };
  features: string[];
  cta: LocaleLink;
  highlighted?: boolean;
  badge?: string;
}

export interface V0FaqEntry {
  question: string;
  answer: string;
}

export interface V0ToolCardCopy {
  slug: V0ToolSlug;
  eyebrow: string;
  title: string;
  description: string;
  tags: string[];
  ctaLabel: string;
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCta: LocaleLink;
  heroSecondaryCta: LocaleLink;
  heroPoints: string[];
  workspaceEyebrow: string;
  workspaceTitle: string;
  workspaceDescription: string;
  stageTitle: string;
  stageDescription: string;
  stageStats: Array<{ label: string; value: string }>;
  faq: V0FaqEntry[];
}

export interface V0SiteCopy {
  navigation: {
    ariaLabel: string;
    brandName: string;
    brandTagline: string;
    links: LocaleLink[];
    resourcesMenu: {
      label: string;
      links: LocaleLink[];
    };
    loginLabel: string;
    primaryCta: LocaleLink;
    workspaceLabel: string;
    logoutLabel: string;
    creditsLabel: string;
    languageLabel: string;
  };
  footer: {
    description: string;
    columns: V0FooterColumn[];
    socialLinks: V0FooterLinkItem[];
    copyright: string;
  };
  home: {
    badge: string;
    title: string;
    description: string;
    primaryCta: LocaleLink;
    secondaryCta: LocaleLink;
    stats: Array<{ value: string; label: string }>;
    stageTitle: string;
    stageDescription: string;
    trustTitle: string;
    trustLogos: string[];
    bentoTitle: string;
    bentoDescription: string;
    bentoCards: V0BentoCard[];
    toolSectionTitle: string;
    toolSectionDescription: string;
    examplesTitle: string;
    examplesDescription: string;
    examples: V0ExampleCard[];
    finalTitle: string;
    finalDescription: string;
  };
  pricing: {
    badge: string;
    title: string;
    description: string;
    monthlyLabel: string;
    yearlyLabel: string;
    savingsLabel: string;
    note: string;
    plans: V0PricingPlan[];
    faqTitle: string;
    faqDescription: string;
    faq: V0FaqEntry[];
    finalTitle: string;
    finalDescription: string;
  };
  workspace: {
    badge: string;
    title: string;
    description: string;
    primaryCta: LocaleLink;
    secondaryCta: LocaleLink;
    quickStartTitle: string;
    quickStartDescription: string;
    quickSteps: string[];
    examplesTitle: string;
    examplesDescription: string;
    examples: V0ExampleCard[];
    finalTitle: string;
    finalDescription: string;
    fallbackEmptyState: string;
  };
  auth: {
    login: {
      badge: string;
      title: string;
      description: string;
      bullets: string[];
    };
    register: {
      badge: string;
      title: string;
      description: string;
      bullets: string[];
    };
  };
  tools: Record<V0ToolSlug, V0ToolCardCopy>;
}

const en: V0SiteCopy = {
  navigation: {
    ariaLabel: "Main navigation",
    brandName: "AITOOL Studio",
    brandTagline: "V0 Image Lab",
    links: [
      { label: "Home", href: "/" },
      { label: "Features", href: "/#features" },
      { label: "Tools", href: "/#image-tools" },
      { label: "Pricing", href: "/pricing" },
      { label: "Resources", href: "/#resources" },
    ],
    resourcesMenu: {
      label: "Resources",
      links: [
        { label: "FAQ", href: "/faq" },
        { label: "Blogs", href: "/blogs" },
      ],
    },
    loginLabel: "Log in",
    primaryCta: { label: "Start free", href: "/tools" },
    workspaceLabel: "Open workspace",
    logoutLabel: "Log out",
    creditsLabel: "credits",
    languageLabel: "Language",
  },
  footer: {
    description:
      "A focused image AI workspace for clean cutouts, sharper detail, scene swaps, and faster production delivery.",
    columns: [
      {
        title: "Product",
        links: [
          { label: "Home", href: "/" },
          { label: "Features", href: "/tools" },
          { label: "Pricing", href: "/pricing" },
          { label: "Workspace", href: "/tools" },
        ],
      },
      {
        title: "Resources",
        links: [
          { label: "Quick Start", href: "/tools" },
          { label: "Background Remover", href: "/tools/background-remover" },
          { label: "Magic Eraser", href: "/tools/magic-eraser" },
          { label: "Image Upscaler", href: "/tools/image-upscaler" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "Login", href: "/login" },
          { label: "Register", href: "/register" },
          { label: "Image Tools", href: "/tools" },
          { label: "Watermark Remover", href: "/tools/watermark-remover" },
        ],
      },
      {
        title: "Legal",
        links: [
          { label: "Privacy" },
          { label: "Terms" },
          { label: "Security" },
          { label: "Cookie" },
          { label: "License" },
        ],
      },
    ],
    socialLinks: [{ label: "Twitter" }, { label: "GitHub" }, { label: "Discord" }],
    copyright: "© 2026 AITOOL Studio. All rights reserved.",
  },
  home: {
    badge: "AI IMAGE WORKFLOW",
    title: "Create a sharper image workflow with a cleaner V0-style surface",
    description:
      "The landing page explains the system in seconds. The workspace handles the real job: upload, run, compare, and download polished image outputs.",
    primaryCta: { label: "Open workspace", href: "/tools" },
    secondaryCta: { label: "See pricing", href: "/pricing" },
    stats: [
      { value: "5", label: "Public image tools" },
      { value: "2", label: "Languages" },
      { value: "1", label: "Unified workspace" },
    ],
    stageTitle: "A landing hero that previews the outcome before users enter the tool flow",
    stageDescription:
      "Keep the public site cinematic and light. Put the real execution workspace behind a focused tool page.",
    trustTitle: "Teams use the same workbench for everyday cleanup, detail recovery, and scene changes.",
    trustLogos: ["Catalog teams", "Brand studios", "Ecommerce ops", "Creative leads", "Content pipelines", "Photo teams"],
    bentoTitle: "A tighter product story works better than a crowded AI catalog",
    bentoDescription:
      "Every block on the site points to one clear outcome: cleaner images, faster review, and a more stable production path.",
    bentoCards: [
      {
        id: "cleanup-suite",
        eyebrow: "Cleanup suite",
        title: "Remove clutter, backgrounds, and unwanted marks without opening a heavy editor",
        description:
          "Start with the tools that clean an image fastest. Use them when the job is to fix, polish, and export.",
        points: ["Background Remover", "Magic Eraser", "Watermark Remover"],
      },
      {
        id: "detail-recovery",
        eyebrow: "Detail recovery",
        title: "Upscale weak source files before they return to storefronts, ads, and asset libraries",
        description:
          "Keep the workflow narrow: choose the factor, run the job, inspect the result, and download the sharper file.",
        points: ["2x or 4x", "Texture recovery", "Fast comparison"],
      },
      {
        id: "scene-restage",
        eyebrow: "Scene restage",
        title: "Swap the background when a better scene sells the product more clearly",
        description:
          "Use restaging to move a subject into premium studio, lifestyle, or campaign-ready environments.",
        points: ["Studio lighting", "Lifestyle prompts", "Campaign-ready outputs"],
      },
      {
        id: "single-workbench",
        eyebrow: "Single workbench",
        title: "One shell keeps all five image jobs in the same product system",
        description:
          "The interaction model stays familiar whether you are cutting out a subject or repairing a watermark.",
        points: ["Unified navigation", "Shared result review", "Consistent downloads"],
      },
      {
        id: "seo-surface",
        eyebrow: "Clean front door",
        title: "The public site stays concise so the product feels premium instead of overloaded",
        description:
          "The V0-style surface focuses on hierarchy, motion, and clarity rather than stacking every module at once.",
        points: ["Short sections", "Glass layers", "Bento rhythm"],
      },
    ],
    toolSectionTitle: "Five focused tools, one visual system",
    toolSectionDescription:
      "Each tool gets its own direct route, its own searchable page, and one short path into the shared workspace.",
    examplesTitle: "Static examples are enough when the product story is already clear",
    examplesDescription:
      "Use a few strong examples to show what the system does best, then move users into the workbench instead of burying them in content.",
    examples: [
      {
        tag: "Catalog",
        title: "Product cutout for clean listing cards",
        description: "Remove the original background and export a cleaner asset for a storefront or catalog feed.",
      },
      {
        tag: "Rescue",
        title: "Recover detail from a soft source image",
        description: "Upscale a compressed or low-resolution file before it returns to ads, PDPs, or social launches.",
      },
      {
        tag: "Restage",
        title: "Place the subject into a brighter premium scene",
        description: "Swap a distracting setting for a more controlled, campaign-ready visual environment.",
      },
    ],
    finalTitle: "Move from preview to production in the same image system",
    finalDescription:
      "Use the V0-style landing page to set the tone, then switch into the workspace when you are ready to process real images.",
  },
  pricing: {
    badge: "PRICING",
    title: "Simple plans for repeatable image production",
    description:
      "Start light, scale only when image volume grows, and keep pricing as clear as the product surface itself.",
    monthlyLabel: "Monthly",
    yearlyLabel: "Yearly",
    savingsLabel: "Save 20%",
    note: "All plans include the same five public image tools. Higher tiers unlock more monthly volume, faster processing, and stronger team support.",
    plans: [
      {
        name: "Starter",
        description: "For light weekly cleanup and early validation.",
        price: { monthly: 0, yearly: 0, unit: "/month" },
        features: ["30 images per month", "All 5 image tools", "Single-user workspace", "Basic result history"],
        cta: { label: "Start free", href: "/register" },
      },
      {
        name: "Pro",
        description: "For stores, creators, and small content teams.",
        price: { monthly: 99, yearly: 79, unit: "/month" },
        features: ["500 images per month", "Priority processing", "4x upscale support", "Longer result retention", "Team billing"],
        cta: { label: "Start Pro", href: "/register" },
        highlighted: true,
        badge: "Most popular",
      },
      {
        name: "Business",
        description: "For larger image pipelines and shared production flows.",
        price: { monthly: 499, yearly: 399, unit: "/month" },
        features: ["Unlimited jobs", "Shared workspace controls", "Usage reporting", "Priority support", "Procurement support"],
        cta: { label: "Contact sales", href: "/register" },
      },
    ],
    faqTitle: "Short answers before the team commits",
    faqDescription: "Pricing should help users make a decision quickly, then get out of the way.",
    faq: [
      {
        question: "Do all plans include the same five tools?",
        answer: "Yes. The difference is monthly volume, queue priority, and the level of team support around the same workbench.",
      },
      {
        question: "Can I start free and upgrade later?",
        answer: "Yes. The free tier is designed for low-risk testing before the workflow becomes part of a steady content pipeline.",
      },
      {
        question: "Does the workspace change after an upgrade?",
        answer: "No. The interface stays consistent so users never have to relearn the product surface when volume increases.",
      },
    ],
    finalTitle: "Choose a plan, then move straight into the workspace",
    finalDescription: "The pricing page stays short so users can get back to real image work as fast as possible.",
  },
  workspace: {
    badge: "WORKSPACE",
    title: "One workbench for cleanup, recovery, restaging, and export",
    description:
      "Pick the mode first, then move through a focused two-column workflow without loading a noisy editor or a long marketing page.",
    primaryCta: { label: "Start with cutout", href: "/tools/background-remover" },
    secondaryCta: { label: "Create account", href: "/register" },
    quickStartTitle: "A faster path from upload to result",
    quickStartDescription: "The workspace is intentionally narrow: choose the tool, upload the image, run the job, inspect the output, and download.",
    quickSteps: [
      "Choose the image tool that matches the job instead of bouncing across unrelated AI modules.",
      "Upload one file, add the minimum prompt or option when the tool needs it, and start the run.",
      "Review the result side by side, then download or jump straight into the next tool in the same shell.",
    ],
    examplesTitle: "A few production patterns to start from",
    examplesDescription: "Keep the workbench focused on tool entry, but still show a small set of common paths to reduce hesitation.",
    examples: [
      {
        tag: "Storefront",
        title: "Cut out a product, then restage it for a cleaner PDP",
        description: "Use background removal first, then move into a brighter studio or lifestyle scene when the listing needs more lift.",
      },
      {
        tag: "Library rescue",
        title: "Upscale older files before they go back into rotation",
        description: "Recover detail from weaker originals so older assets can re-enter campaigns or product libraries.",
      },
      {
        tag: "Fast repair",
        title: "Erase distractions and clean watermarks before export",
        description: "Fix a distracting corner or overlay, then send the file back to review without opening a complex design tool.",
      },
    ],
    finalTitle: "Choose the tool mode and keep moving",
    finalDescription: "The workbench surface is where the real image job begins, not another place to read long landing copy.",
    fallbackEmptyState: "The public image tool set is still syncing. Please refresh in a moment.",
  },
  auth: {
    login: {
      badge: "ACCOUNT ACCESS",
      title: "Sign in to keep image jobs, downloads, and workspace history in one place",
      description: "The visual shell stays premium, but the account flow remains simple: open the workspace, run the tool, and keep moving.",
      bullets: [
        "Return to the same workspace shell after authentication.",
        "Keep image history and credits attached to one account.",
        "Move between tools without leaving the product system.",
      ],
    },
    register: {
      badge: "CREATE ACCOUNT",
      title: "Set up the account once, then process every image job from the same workbench",
      description: "Registration should feel lightweight so users can move into the tool flow instead of getting stuck in a heavy onboarding step.",
      bullets: [
        "Open all five image tools from one account.",
        "Keep runs, downloads, and credits in one place.",
        "Jump straight to the locale-specific workspace after signup.",
      ],
    },
  },
  tools: {
    "background-remover": {
      slug: "background-remover",
      eyebrow: "Cleanup",
      title: "Background Remover",
      description: "Cut out the subject fast and export a cleaner transparent image for catalogs, campaign cards, and studio handoff.",
      tags: ["Transparent PNG", "Hair edge", "Product cutout"],
      ctaLabel: "Open tool",
      heroEyebrow: "BACKGROUND REMOVER",
      heroTitle: "Isolate the subject without losing the fine edge work",
      heroDescription:
        "Use a focused cutout workflow when the fastest path is a clean transparent export rather than a full design session.",
      heroPrimaryCta: { label: "Start removing background", href: "/tools/background-remover#workspace" },
      heroSecondaryCta: { label: "View pricing", href: "/pricing" },
      heroPoints: ["Fine edge recovery", "Transparent export", "Catalog-ready result"],
      workspaceEyebrow: "WORKSPACE",
      workspaceTitle: "Upload once, inspect the cutout, then export the clean asset",
      workspaceDescription: "The workspace keeps just the controls that matter for a fast transparent-background pass.",
      stageTitle: "Before and after cutout review",
      stageDescription: "Preview the subject edge quality in a cleaner V0-style stage before running the full workspace flow.",
      stageStats: [
        { label: "Output", value: "PNG / WebP" },
        { label: "Best for", value: "Products / portraits" },
        { label: "Focus", value: "Fine edges" },
      ],
      faq: [
        {
          question: "What images work best for background removal?",
          answer: "Products, portraits, and clean subject shots benefit most because edge recovery matters more than heavy scene reconstruction.",
        },
        {
          question: "Can I export a transparent result?",
          answer: "Yes. The workspace is set up for clean transparent export so the result can move into storefronts, mockups, or design files quickly.",
        },
        {
          question: "Should I upscale before or after cutout?",
          answer: "In most cases, cut out the subject first, then upscale the cleaner result if you need more detail for the final output.",
        },
      ],
    },
    "image-upscaler": {
      slug: "image-upscaler",
      eyebrow: "Enhance",
      title: "Image Upscaler",
      description: "Recover detail from weak source files before they go back into storefronts, ads, or campaign production.",
      tags: ["2x / 4x", "Texture recovery", "Sharper detail"],
      ctaLabel: "Open tool",
      heroEyebrow: "IMAGE UPSCALER",
      heroTitle: "Recover detail from soft or compressed images without changing the workflow",
      heroDescription:
        "Keep the job narrow: upload the weaker file, choose the scale, inspect the sharper output, and download.",
      heroPrimaryCta: { label: "Start upscaling", href: "/tools/image-upscaler#workspace" },
      heroSecondaryCta: { label: "Compare plans", href: "/pricing" },
      heroPoints: ["2x or 4x scale", "Sharper texture", "Fast review"],
      workspaceEyebrow: "WORKSPACE",
      workspaceTitle: "Choose the scale, run the pass, and review the sharper output",
      workspaceDescription: "The workbench keeps upscaling simple so the result is easier to evaluate and ship.",
      stageTitle: "Detail recovery stage",
      stageDescription: "Show the stronger texture and clarity before the user opens the full execution flow.",
      stageStats: [
        { label: "Scale", value: "2x / 4x" },
        { label: "Best for", value: "Soft originals" },
        { label: "Focus", value: "Texture" },
      ],
      faq: [
        {
          question: "When should I use the upscaler?",
          answer: "Use it when the source file is too soft, too compressed, or not strong enough to return to a storefront, ad set, or asset library.",
        },
        {
          question: "Is 4x always the right choice?",
          answer: "Not always. Start with 2x when you need a more controlled lift, then move to 4x for weaker originals that need a stronger recovery step.",
        },
        {
          question: "Can I upscale after cleanup?",
          answer: "Yes. Many teams clean the image first, then upscale the cleaner version to avoid enlarging distractions or rough edges.",
        },
      ],
    },
    "magic-eraser": {
      slug: "magic-eraser",
      eyebrow: "Cleanup",
      title: "Magic Eraser",
      description: "Remove distracting objects, text, and small visual noise with a lighter repair workflow.",
      tags: ["Object removal", "Repair blend", "Fast cleanup"],
      ctaLabel: "Open tool",
      heroEyebrow: "MAGIC ERASER",
      heroTitle: "Erase distractions and repair the scene without opening a full retouching app",
      heroDescription:
        "Use the workspace when the job is simple: identify the element, describe the repair, review the blend, and export the cleaner frame.",
      heroPrimaryCta: { label: "Start cleanup", href: "/tools/magic-eraser#workspace" },
      heroSecondaryCta: { label: "See pricing", href: "/pricing" },
      heroPoints: ["Prompt-guided repair", "Distraction cleanup", "Faster approval"],
      workspaceEyebrow: "WORKSPACE",
      workspaceTitle: "Upload the frame, describe the removal, and review the repaired area",
      workspaceDescription: "The workbench narrows the cleanup task so users can focus on the repair result instead of a complex editor.",
      stageTitle: "Repair preview stage",
      stageDescription: "A lightweight preview gives users confidence before they move into the execution panel.",
      stageStats: [
        { label: "Best for", value: "Small distractions" },
        { label: "Guidance", value: "Short prompt" },
        { label: "Focus", value: "Natural blend" },
      ],
      faq: [
        {
          question: "What kinds of elements should I erase here?",
          answer: "Use it for small objects, text, light clutter, and distracting details that can be repaired naturally without a full reconstruction workflow.",
        },
        {
          question: "Does the prompt matter?",
          answer: "Yes. Short, concrete instructions make it easier to rebuild texture and keep the repaired area believable.",
        },
        {
          question: "Should I use Magic Eraser or Watermark Remover?",
          answer: "Use Magic Eraser for general cleanup. Use Watermark Remover when the main task is removing a watermark or overlay specifically.",
        },
      ],
    },
    "change-background": {
      slug: "change-background",
      eyebrow: "Restage",
      title: "Change Background",
      description: "Put the subject into a cleaner studio or lifestyle scene when the existing background is not helping the product sell.",
      tags: ["Studio scene", "Lifestyle prompt", "Product restage"],
      ctaLabel: "Open tool",
      heroEyebrow: "CHANGE BACKGROUND",
      heroTitle: "Restage the subject in a brighter, more premium environment",
      heroDescription:
        "Move from a distracting source setting into a controlled scene that feels more useful for ecommerce, campaigns, and branded assets.",
      heroPrimaryCta: { label: "Start restaging", href: "/tools/change-background#workspace" },
      heroSecondaryCta: { label: "Open workspace", href: "/tools" },
      heroPoints: ["Prompt-guided scenes", "Studio or lifestyle", "Campaign-ready output"],
      workspaceEyebrow: "WORKSPACE",
      workspaceTitle: "Upload the subject, define the scene, and review the new environment",
      workspaceDescription: "Keep scene changes inside the same workbench so the user does not have to learn a different tool surface.",
      stageTitle: "Restage preview",
      stageDescription: "Preview the mood, lighting, and placement before moving deeper into the execution flow.",
      stageStats: [
        { label: "Modes", value: "Studio / lifestyle" },
        { label: "Best for", value: "Products / portraits" },
        { label: "Focus", value: "Scene quality" },
      ],
      faq: [
        {
          question: "What should I describe in the prompt?",
          answer: "Focus on scene type, lighting, and mood. Short, direct prompts help the system keep the subject readable while changing the environment.",
        },
        {
          question: "Is this better for products or portraits?",
          answer: "Both can work, but the strongest early use case is product imagery that needs a cleaner hero scene or a more premium campaign background.",
        },
        {
          question: "Should I remove the background first?",
          answer: "Sometimes. If the subject edge is weak or the original scene is busy, cutting the subject out first can improve the final restage result.",
        },
      ],
    },
    "watermark-remover": {
      slug: "watermark-remover",
      eyebrow: "Cleanup",
      title: "Watermark Remover",
      description: "Clean lighter overlays, corner logos, and watermark text with a more focused repair workflow.",
      tags: ["Overlay cleanup", "Corner logo", "Repair export"],
      ctaLabel: "Open tool",
      heroEyebrow: "WATERMARK REMOVER",
      heroTitle: "Repair watermarked images without pushing users into a noisy retouching surface",
      heroDescription:
        "Use a tighter cleanup path when the goal is to remove overlays, inspect the repaired zone, and export the cleaner image fast.",
      heroPrimaryCta: { label: "Start removing watermark", href: "/tools/watermark-remover#workspace" },
      heroSecondaryCta: { label: "See pricing", href: "/pricing" },
      heroPoints: ["Overlay cleanup", "Text watermark repair", "Faster export"],
      workspaceEyebrow: "WORKSPACE",
      workspaceTitle: "Upload the file, run the cleanup, and inspect the repaired overlay area",
      workspaceDescription: "The workspace keeps watermark repair focused so users can review the result quickly and decide if the export is ready.",
      stageTitle: "Watermark cleanup stage",
      stageDescription: "Preview the cleaner frame and repaired texture before running the real execution path.",
      stageStats: [
        { label: "Best for", value: "Light overlays" },
        { label: "Output", value: "Clean export" },
        { label: "Focus", value: "Texture repair" },
      ],
      faq: [
        {
          question: "What type of watermarks does this handle best?",
          answer: "It works best on lighter overlays, corner marks, and text watermarks where the surrounding texture can be rebuilt cleanly.",
        },
        {
          question: "Can it fix complex repeating marks?",
          answer: "Complex repeating watermarks are the highest-risk case. Use this workflow first, then inspect the repaired area carefully before export.",
        },
        {
          question: "Should I switch to Magic Eraser instead?",
          answer: "If the overlay behaves more like a generic distraction than a watermark, Magic Eraser can be a better fit for the cleanup pass.",
        },
      ],
    },
  },
};

const zhCN: V0SiteCopy = {
  navigation: {
    ariaLabel: "主导航",
    brandName: "AITOOL Studio",
    brandTagline: "V0 图片工作流",
    links: [
      { label: "首页", href: "/" },
      { label: "功能", href: "/#features" },
      { label: "工具", href: "/#image-tools" },
      { label: "价格", href: "/pricing" },
      { label: "资源", href: "/#resources" },
    ],
    resourcesMenu: {
      label: "资源",
      links: [
        { label: "FAQ", href: "/faq" },
        { label: "Blogs", href: "/blogs" },
      ],
    },
    loginLabel: "登录",
    primaryCta: { label: "免费开始", href: "/tools" },
    workspaceLabel: "打开工作台",
    logoutLabel: "退出登录",
    creditsLabel: "额度",
    languageLabel: "语言切换",
  },
  footer: {
    description: "一个聚焦图片处理的 AI 工作空间，覆盖抠图、放大、局部清理、换背景和去水印。",
    columns: [
      {
        title: "产品",
        links: [
          { label: "首页", href: "/" },
          { label: "功能", href: "/tools" },
          { label: "价格", href: "/pricing" },
          { label: "工作台", href: "/tools" },
        ],
      },
      {
        title: "资源",
        links: [
          { label: "快速开始", href: "/tools" },
          { label: "背景移除", href: "/tools/background-remover" },
          { label: "魔法橡皮擦", href: "/tools/magic-eraser" },
          { label: "图像放大", href: "/tools/image-upscaler" },
        ],
      },
      {
        title: "公司",
        links: [
          { label: "登录", href: "/login" },
          { label: "注册", href: "/register" },
          { label: "图片工具", href: "/tools" },
          { label: "一键去水印", href: "/tools/watermark-remover" },
        ],
      },
      {
        title: "法律",
        links: [
          { label: "隐私" },
          { label: "条款" },
          { label: "安全" },
          { label: "Cookie" },
          { label: "许可证" },
        ],
      },
    ],
    socialLinks: [{ label: "Twitter" }, { label: "GitHub" }, { label: "Discord" }],
    copyright: "© 2026 AITOOL Studio. 保留所有权利。",
  },
  home: {
    badge: "AI 图片工作流",
    title: "用更干净的 V0 风格界面，承接更稳定的图片处理工作流",
    description: "首页只负责建立质感和理解成本，真正的上传、执行、对比、下载，全部放进统一工作台里完成。",
    primaryCta: { label: "打开工作台", href: "/tools" },
    secondaryCta: { label: "查看价格", href: "/pricing" },
    stats: [
      { value: "5", label: "公开图片工具" },
      { value: "2", label: "双语站点" },
      { value: "1", label: "统一工作台" },
    ],
    stageTitle: "先用首页把结果感讲清楚，再让用户进入真实工具流",
    stageDescription: "公开页保持克制和高级感，真正的执行动作放进更聚焦的工作台页面。",
    trustTitle: "同一套工作台，承接日常抠图、修复、放大和场景重设。",
    trustLogos: ["商品团队", "品牌设计", "电商运营", "创意负责人", "内容中台", "图片后期"],
    bentoTitle: "相比堆很多 AI 模块，收紧成 5 个图片工具更容易建立信任",
    bentoDescription: "整站所有区块都围绕同一个目标展开：让图片更干净、更清晰、更适合直接投入生产使用。",
    bentoCards: [
      {
        id: "cleanup-suite",
        eyebrow: "清理工具组",
        title: "不打开重型编辑器，也能快速移除背景、杂物和不需要的覆盖层",
        description: "当任务目标只是清理和导出时，更轻的图片工具路径比复杂编辑器更高效。",
        points: ["背景移除", "魔法橡皮擦", "一键去水印"],
      },
      {
        id: "detail-recovery",
        eyebrow: "细节修复",
        title: "先把低清原图救回来，再重新投入商品页、广告和素材库",
        description: "图像放大只保留必要动作：选倍率、跑任务、看结果、下载高清图。",
        points: ["2 倍 / 4 倍", "细节恢复", "快速对比"],
      },
      {
        id: "scene-restage",
        eyebrow: "场景重设",
        title: "当原始背景不够高级时，把主体放进更适合销售的场景里",
        description: "换背景不是做复杂设计，而是把主体迁移到更适合电商和营销的环境。",
        points: ["影棚场景", "生活方式场景", "活动素材输出"],
      },
      {
        id: "single-workbench",
        eyebrow: "统一工作台",
        title: "5 个图片任务共用一个工作台，操作成本更低，切换也更顺手",
        description: "无论是抠图还是去水印，交互和结果检查方式都保持统一。",
        points: ["统一导航", "统一结果检查", "统一下载链路"],
      },
      {
        id: "seo-surface",
        eyebrow: "克制前台",
        title: "首页和公开页更像产品外壳，而不是堆满内容的 AI 大卖场",
        description: "V0 风格的重点是层级、动效和质感，而不是把所有信息一次性堆上来。",
        points: ["短区块", "玻璃拟态", "Bento 节奏"],
      },
    ],
    toolSectionTitle: "5 个工具，一套视觉系统",
    toolSectionDescription: "每个工具都有独立可搜索页面，也都能在同一个工作台体系里完成真实执行。",
    examplesTitle: "当产品叙事已经清晰时，少量静态案例就够了",
    examplesDescription: "案例只负责降低理解成本，不再做内容瀑布流，让用户尽快进入真实工作台。",
    examples: [
      {
        tag: "商品图",
        title: "为商品卡片导出更干净的透明背景素材",
        description: "先移除背景，再把结果用于商品列表、详情页和品牌素材库。",
      },
      {
        tag: "救图",
        title: "把一张偏糊的原图重新拉回可用状态",
        description: "图像放大适合修复旧素材、压缩图和分辨率不足的营销图。",
      },
      {
        tag: "重设场景",
        title: "把主体放进更高级、更统一的销售场景中",
        description: "当原始环境不够理想时，换背景能更快把素材推向可商用状态。",
      },
    ],
    finalTitle: "先在首页建立信任，再在工作台里完成真实图片任务",
    finalDescription: "首页保持精炼，工作台承接生产动作，这样整站气质和产品效率才能同时成立。",
  },
  pricing: {
    badge: "价格",
    title: "适合重复图片生产的简单套餐",
    description: "先低门槛开始，只有当图片处理量稳定增长时再升级，不让价格页成为理解负担。",
    monthlyLabel: "月付",
    yearlyLabel: "年付",
    savingsLabel: "节省 20%",
    note: "所有套餐都包含同样的 5 个公开图片工具，不同点主要在于月处理量、速度优先级和团队支持能力。",
    plans: [
      {
        name: "Starter",
        description: "适合轻量测试和低频图片处理。",
        price: { monthly: 0, yearly: 0, unit: "/月" },
        features: ["每月 30 张图片", "5 个公开图片工具", "单人工作台", "基础历史记录"],
        cta: { label: "免费开始", href: "/register" },
      },
      {
        name: "Pro",
        description: "适合创作者、店铺和小团队。",
        price: { monthly: 99, yearly: 79, unit: "/月" },
        features: ["每月 500 张图片", "优先处理", "支持 4 倍放大", "更长结果保留", "团队结算"],
        cta: { label: "开始 Pro", href: "/register" },
        highlighted: true,
        badge: "最受欢迎",
      },
      {
        name: "Business",
        description: "适合更大的图片生产链路和多人协作。",
        price: { monthly: 499, yearly: 399, unit: "/月" },
        features: ["不限量任务", "共享工作台控制", "用量报告", "优先支持", "采购支持"],
        cta: { label: "联系销售", href: "/register" },
      },
    ],
    faqTitle: "团队下决定前，先看这几个简短问题",
    faqDescription: "价格页只解决决策问题，不再额外堆复杂叙事。",
    faq: [
      {
        question: "所有套餐都包含同样的 5 个工具吗？",
        answer: "是的，主要差异在于图片处理量、优先级和团队支持，而不是工具种类本身。",
      },
      {
        question: "可以先免费用再升级吗？",
        answer: "可以，免费档就是为了先验证流程，再决定是否把它纳入稳定生产链路。",
      },
      {
        question: "升级后工作台会变化吗？",
        answer: "不会，工作台保持一致，用户不需要重新学习界面。",
      },
    ],
    finalTitle: "选好套餐后，直接进入工作台开始处理图片",
    finalDescription: "价格页保持简洁，避免用户还没开始使用就已经被信息量压住。",
  },
  workspace: {
    badge: "工作台",
    title: "一个工作台，承接清理、修复、放大、换背景和导出",
    description: "先选工具模式，再进入更聚焦的上传和结果检查流程，不需要跳来跳去，也不需要复杂编辑器。",
    primaryCta: { label: "先从抠图开始", href: "/tools/background-remover" },
    secondaryCta: { label: "创建账户", href: "/register" },
    quickStartTitle: "从上传到结果，路径更短",
    quickStartDescription: "工作台只保留最必要的步骤：选工具、上传图片、执行任务、检查结果、下载输出。",
    quickSteps: [
      "先选当前任务对应的图片工具，而不是在一堆泛 AI 功能里来回跳。",
      "上传图片后，只填写必要提示词或选项，然后直接执行。",
      "在同一个工作台里检查结果、下载输出，必要时再切到下一个工具继续处理。",
    ],
    examplesTitle: "几个最常见的生产路径",
    examplesDescription: "工作台的重点还是工具入口本身，但少量案例能帮助用户更快进入状态。",
    examples: [
      {
        tag: "商品页",
        title: "先抠图，再换成更适合售卖的背景",
        description: "背景移除后，再进入换背景流程，通常更容易做出干净的商品主图。",
      },
      {
        tag: "旧图库",
        title: "把旧图放大修复后重新投入使用",
        description: "图像放大适合让旧素材重新回到广告、详情页和品牌内容里。",
      },
      {
        tag: "快速修图",
        title: "清理杂物或水印，再直接导出结果",
        description: "当任务只是修干净而不是重做设计时，这条路径更轻更快。",
      },
    ],
    finalTitle: "选好模式，直接开始处理图片",
    finalDescription: "工作台应该是生产界面，不应该再继续承担一堆营销说明。",
    fallbackEmptyState: "公开图片工具正在同步，请稍后刷新重试。",
  },
  auth: {
    login: {
      badge: "账户入口",
      title: "登录后把图片任务、下载结果和工作台历史放在同一个地方",
      description: "外层视觉保持高级感，但账户流程本身应该足够轻，不打断用户进入真实工具链路。",
      bullets: [
        "登录后继续停留在同一套工作台系统中。",
        "把图片历史和额度都挂在一个账户上。",
        "不同工具之间可以更顺滑地来回切换。",
      ],
    },
    register: {
      badge: "创建账户",
      title: "只注册一次，之后所有图片任务都在同一个工作台中完成",
      description: "注册页不再堆营销，而是尽快把用户带进工作台和真实图片处理链路。",
      bullets: [
        "一个账户即可打开 5 个公开图片工具。",
        "统一保留执行历史、下载结果和额度。",
        "注册成功后直接回到当前语言对应的工作台。",
      ],
    },
  },
  tools: {
    "background-remover": {
      slug: "background-remover",
      eyebrow: "清理",
      title: "背景移除",
      description: "快速抠出主体并导出更干净的透明背景图，适合商品图、人像和品牌素材。",
      tags: ["透明背景", "发丝边缘", "商品抠图"],
      ctaLabel: "打开工具",
      heroEyebrow: "背景移除",
      heroTitle: "在不损失细边缘的前提下，把主体从背景中干净分离出来",
      heroDescription: "当任务目标只是快速导出干净主体图时，聚焦型抠图工作流比复杂设计流程更高效。",
      heroPrimaryCta: { label: "开始抠图", href: "/tools/background-remover#workspace" },
      heroSecondaryCta: { label: "查看价格", href: "/pricing" },
      heroPoints: ["细边缘保留", "透明背景导出", "适合商品卡片"],
      workspaceEyebrow: "工作区",
      workspaceTitle: "上传一次，检查边缘质量，然后导出干净素材",
      workspaceDescription: "工作区只保留对抠图结果最重要的控制项，让检查和导出更快。",
      stageTitle: "抠图前后预览",
      stageDescription: "先用更轻的舞台感预览结果，再进入真实工作区执行完整流程。",
      stageStats: [
        { label: "输出", value: "PNG / WebP" },
        { label: "适合", value: "商品 / 人像" },
        { label: "重点", value: "边缘质量" },
      ],
      faq: [
        {
          question: "哪些图片最适合用背景移除？",
          answer: "商品图、人像和主体明确的图片效果通常最好，因为这类图片对边缘质量要求更高，也更适合透明背景导出。",
        },
        {
          question: "可以直接导出透明背景吗？",
          answer: "可以，工作区本身就是围绕透明背景导出设计的，方便后续直接进商品页、设计稿或素材库。",
        },
        {
          question: "应该先抠图还是先放大？",
          answer: "大多数情况下建议先抠图，再对更干净的结果做放大处理，这样更容易保住主体边缘。",
        },
      ],
    },
    "image-upscaler": {
      slug: "image-upscaler",
      eyebrow: "增强",
      title: "图像放大",
      description: "把低清、压缩或偏糊的图片重新拉回可用状态，再重新投入商品页、广告和素材库。",
      tags: ["2 倍 / 4 倍", "细节恢复", "清晰度提升"],
      ctaLabel: "打开工具",
      heroEyebrow: "图像放大",
      heroTitle: "把偏软、偏糊的图片拉回到更适合交付的清晰度",
      heroDescription: "流程保持简单：上传原图、选择倍率、检查增强结果，然后直接下载。",
      heroPrimaryCta: { label: "开始放大", href: "/tools/image-upscaler#workspace" },
      heroSecondaryCta: { label: "对比套餐", href: "/pricing" },
      heroPoints: ["2 倍或 4 倍", "纹理恢复", "快速检查"],
      workspaceEyebrow: "工作区",
      workspaceTitle: "选择倍率、执行增强，然后检查更清晰的结果",
      workspaceDescription: "图像放大工作区保持克制，让用户更容易把注意力放在细节恢复上。",
      stageTitle: "清晰度恢复预览",
      stageDescription: "在进入真实执行前，先用更强的细节对比建立结果预期。",
      stageStats: [
        { label: "倍率", value: "2 倍 / 4 倍" },
        { label: "适合", value: "低清原图" },
        { label: "重点", value: "纹理" },
      ],
      faq: [
        {
          question: "什么情况下适合用图像放大？",
          answer: "当原图分辨率不足、压缩痕迹明显或清晰度不够支撑商品页和广告投放时，图像放大会更合适。",
        },
        {
          question: "4 倍一定比 2 倍更好吗？",
          answer: "不一定，2 倍通常更稳，4 倍适合质量更差、需要更强恢复的原图。",
        },
        {
          question: "清理和放大哪个先做？",
          answer: "如果原图有明显杂物、背景问题或水印，通常建议先清理，再对更干净的图做放大。",
        },
      ],
    },
    "magic-eraser": {
      slug: "magic-eraser",
      eyebrow: "清理",
      title: "魔法橡皮擦",
      description: "移除局部杂物、文字和干扰元素，用更轻的修补流程完成清理。",
      tags: ["局部消除", "修补融合", "快速清理"],
      ctaLabel: "打开工具",
      heroEyebrow: "魔法橡皮擦",
      heroTitle: "不打开复杂修图软件，也能快速擦除干扰元素并补齐画面",
      heroDescription: "当任务只是局部清理时，用更聚焦的修补工作流通常比重型编辑器更顺手。",
      heroPrimaryCta: { label: "开始清理", href: "/tools/magic-eraser#workspace" },
      heroSecondaryCta: { label: "查看价格", href: "/pricing" },
      heroPoints: ["提示词修补", "局部清理", "更快审稿"],
      workspaceEyebrow: "工作区",
      workspaceTitle: "上传图片，描述要移除的元素，然后检查修补是否自然",
      workspaceDescription: "这个工作区把注意力集中在“移除 + 修补”本身，而不是堆太多复杂功能。",
      stageTitle: "修补结果预览",
      stageDescription: "先预览修补后画面的自然度，再进入真实执行流程。",
      stageStats: [
        { label: "适合", value: "小面积杂物" },
        { label: "引导", value: "短提示词" },
        { label: "重点", value: "自然融合" },
      ],
      faq: [
        {
          question: "哪些元素适合用魔法橡皮擦？",
          answer: "适合小物体、文字、局部杂物和轻度干扰元素，尤其是周围纹理相对容易补齐的场景。",
        },
        {
          question: "提示词重要吗？",
          answer: "重要，越明确的描述越有助于系统补出更自然的纹理和边缘。",
        },
        {
          question: "去水印和魔法橡皮擦怎么选？",
          answer: "如果主要目标是去掉水印或覆盖层，优先用去水印；如果是通用杂物清理，魔法橡皮擦更合适。",
        },
      ],
    },
    "change-background": {
      slug: "change-background",
      eyebrow: "重设",
      title: "换背景",
      description: "当原图背景不够高级或不适合售卖时，把主体放进更统一、更有质感的场景里。",
      tags: ["影棚场景", "生活方式", "商品重设"],
      ctaLabel: "打开工具",
      heroEyebrow: "换背景",
      heroTitle: "把主体重新放进更亮、更高级、更适合售卖的环境中",
      heroDescription: "换背景的目标不是做复杂设计，而是更快把素材推向可直接商用的状态。",
      heroPrimaryCta: { label: "开始换背景", href: "/tools/change-background#workspace" },
      heroSecondaryCta: { label: "打开工作台", href: "/tools" },
      heroPoints: ["提示词场景", "影棚或生活方式", "适合商品图"],
      workspaceEyebrow: "工作区",
      workspaceTitle: "上传主体、定义新场景，然后检查新的环境是否自然",
      workspaceDescription: "工作区保持同一套交互逻辑，让换背景也能在统一产品壳层里完成。",
      stageTitle: "场景重设预览",
      stageDescription: "先感受新的光线、氛围和主体摆位，再进入真实执行。",
      stageStats: [
        { label: "模式", value: "影棚 / 生活方式" },
        { label: "适合", value: "商品 / 人像" },
        { label: "重点", value: "场景感" },
      ],
      faq: [
        {
          question: "提示词应该描述什么？",
          answer: "建议优先描述场景类型、光线和氛围，越直接越容易得到更稳定的换背景结果。",
        },
        {
          question: "更适合商品图还是人像？",
          answer: "两者都可以，但当前最强场景依然是商品图和电商主图的背景重设。",
        },
        {
          question: "换背景前要不要先抠图？",
          answer: "如果原图边缘复杂或背景太乱，先做背景移除通常能让最终换背景更稳。",
        },
      ],
    },
    "watermark-remover": {
      slug: "watermark-remover",
      eyebrow: "清理",
      title: "一键去水印",
      description: "针对角落 Logo、文字水印和轻覆盖层做更聚焦的清理和修补。",
      tags: ["覆盖层清理", "角落 Logo", "修补导出"],
      ctaLabel: "打开工具",
      heroEyebrow: "一键去水印",
      heroTitle: "把水印清理流程做得更聚焦，而不是把用户带进复杂修图界面",
      heroDescription: "这条路径专门服务去覆盖层、检查修补结果和快速导出更干净图片。",
      heroPrimaryCta: { label: "开始去水印", href: "/tools/watermark-remover#workspace" },
      heroSecondaryCta: { label: "查看价格", href: "/pricing" },
      heroPoints: ["覆盖层清理", "文字水印修补", "更快导出"],
      workspaceEyebrow: "工作区",
      workspaceTitle: "上传原图、执行清理，然后重点检查被修补的覆盖层区域",
      workspaceDescription: "工作区尽量压缩操作成本，让用户更快判断导出是否可用。",
      stageTitle: "水印修补预览",
      stageDescription: "先预览更干净的画面，再进入真实执行链路。",
      stageStats: [
        { label: "适合", value: "轻覆盖层" },
        { label: "输出", value: "干净导出" },
        { label: "重点", value: "纹理修补" },
      ],
      faq: [
        {
          question: "这种工具最适合清理哪类水印？",
          answer: "更适合角落 Logo、文字水印和较轻的透明覆盖层，这类场景更容易补出自然纹理。",
        },
        {
          question: "复杂重复水印能处理好吗？",
          answer: "复杂重复水印依然是高风险场景，建议执行后重点检查修补区域是否已经达到可交付标准。",
        },
        {
          question: "什么时候该换成魔法橡皮擦？",
          answer: "如果目标更像通用杂物清理，而不是标准水印或覆盖层，魔法橡皮擦通常更适合。",
        },
      ],
    },
  },
};

function buildFrSiteCopy(base: V0SiteCopy): V0SiteCopy {
  return {
    ...base,
    navigation: {
      ...base.navigation,
      links: [
        { label: "Accueil", href: "/" },
        { label: "Fonctionnalités", href: "/#features" },
        { label: "Outils", href: "/#image-tools" },
        { label: "Tarifs", href: "/pricing" },
        { label: "Ressources", href: "/#resources" },
      ],
      resourcesMenu: {
        label: "Ressources",
        links: [
          { label: "FAQ", href: "/faq" },
          { label: "Blogs", href: "/blogs" },
        ],
      },
      loginLabel: "Se connecter",
      primaryCta: { label: "Commencer gratuitement", href: "/tools" },
      workspaceLabel: "Ouvrir l’espace",
      logoutLabel: "Se déconnecter",
      creditsLabel: "crédits",
      languageLabel: "Langue",
    },
    home: {
      ...base.home,
      badge: "STUDIO IA IMAGE",
      primaryCta: { label: "Ouvrir l’espace", href: "/tools" },
      secondaryCta: { label: "Voir les tarifs", href: "/pricing" },
      stats: [
        { value: "5", label: "Outils image" },
        { value: "4", label: "Langues" },
        { value: "24/7", label: "Disponibilité API" },
      ],
    },
    pricing: {
      ...base.pricing,
      badge: "TARIFS",
      monthlyLabel: "Mensuel",
      yearlyLabel: "Annuel",
      savingsLabel: "Économisez 20 %",
      note: "Tous les plans incluent les mêmes 5 outils image publics. Les offres supérieures augmentent la capacité mensuelle et la vitesse.",
    },
    workspace: {
      ...base.workspace,
      badge: "ESPACE",
      primaryCta: { label: "Commencer le détourage", href: "/tools/background-remover" },
      secondaryCta: { label: "Créer un compte", href: "/register" },
    },
    auth: {
      login: {
        ...base.auth.login,
        badge: "ACCÈS ESPACE",
      },
      register: {
        ...base.auth.register,
        badge: "DÉMARRAGE RAPIDE",
      },
    },
  };
}

function buildEsSiteCopy(base: V0SiteCopy): V0SiteCopy {
  return {
    ...base,
    navigation: {
      ...base.navigation,
      links: [
        { label: "Inicio", href: "/" },
        { label: "Funciones", href: "/#features" },
        { label: "Herramientas", href: "/#image-tools" },
        { label: "Precios", href: "/pricing" },
        { label: "Recursos", href: "/#resources" },
      ],
      resourcesMenu: {
        label: "Recursos",
        links: [
          { label: "FAQ", href: "/faq" },
          { label: "Blogs", href: "/blogs" },
        ],
      },
      loginLabel: "Iniciar sesión",
      primaryCta: { label: "Comenzar gratis", href: "/tools" },
      workspaceLabel: "Abrir workspace",
      logoutLabel: "Cerrar sesión",
      creditsLabel: "créditos",
      languageLabel: "Idioma",
    },
    home: {
      ...base.home,
      badge: "ESTUDIO IA DE IMAGEN",
      primaryCta: { label: "Abrir workspace", href: "/tools" },
      secondaryCta: { label: "Ver precios", href: "/pricing" },
      stats: [
        { value: "5", label: "Herramientas de imagen" },
        { value: "4", label: "Idiomas" },
        { value: "24/7", label: "Disponibilidad API" },
      ],
    },
    pricing: {
      ...base.pricing,
      badge: "PRECIOS",
      monthlyLabel: "Mensual",
      yearlyLabel: "Anual",
      savingsLabel: "Ahorra 20%",
      note: "Todos los planes incluyen las mismas 5 herramientas públicas. Los niveles superiores amplían capacidad mensual y velocidad.",
    },
    workspace: {
      ...base.workspace,
      badge: "WORKSPACE",
      primaryCta: { label: "Empezar con recorte", href: "/tools/background-remover" },
      secondaryCta: { label: "Crear cuenta", href: "/register" },
    },
    auth: {
      login: {
        ...base.auth.login,
        badge: "ACCESO AL WORKSPACE",
      },
      register: {
        ...base.auth.register,
        badge: "COMIENZO RÁPIDO",
      },
    },
  };
}

const v0SiteCopyByLocale: Record<Locale, V0SiteCopy> = {
  en,
  "zh-CN": zhCN,
  fr: buildFrSiteCopy(en),
  es: buildEsSiteCopy(en),
};

export function getV0SiteCopy(locale: Locale): V0SiteCopy {
  return v0SiteCopyByLocale[locale];
}

export function getV0ToolCopy(locale: Locale, slug: string): V0ToolCardCopy | null {
  const copy = getV0SiteCopy(locale);
  return copy.tools[slug as V0ToolSlug] ?? null;
}
