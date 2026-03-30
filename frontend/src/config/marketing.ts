import { enabledLocales } from "@/i18n/locales";
import { formatLocaleTemplate, localeMessageTemplates } from "@/i18n/message-templates";
import type { Locale, LocaleMessages, ToolWorkbenchContent } from "@/types/marketing";

import { imageToolContent } from "@/config/image-tool-content";

export const locales: Locale[] = enabledLocales;

const sharedImages = {
  home: "/favicon.ico",
  pricing: "/favicon.ico",
  tools: "/favicon.ico",
  auth: "/favicon.ico",
} as const;

const baseLocaleMessages = {
  en: {
    locale: "en",
    htmlLang: "en",
    titleTemplate: "%s | AITOOL Studio",
    landingHeader: {
      mobileMenuToggleLabel: "Toggle navigation",
      brandName: "AITOOL Studio",
      brandTagline: "Image AI System",
      navLinks: [
        { label: "Features", href: "/#features" },
        { label: "Tools", href: "/#image-tools" },
        { label: "Pricing", href: "/pricing" },
        { label: "Workspace", href: "/tools" },
      ],
      guestActions: {
        loginLabel: "Log in",
        primary: { label: "Start free", href: "/tools" },
      },
      userActions: {
        workspace: { label: "Open workspace", href: "/tools" },
        logoutLabel: "Log out",
        creditsLabel: "credits",
      },
    },
    workbenchHeader: {
      mobileMenuToggleLabel: "Toggle workspace navigation",
      brandName: "AITOOL Studio",
      homeLink: { label: "Home", href: "/" },
      pricingLink: { label: "Pricing", href: "/pricing" },
      toolLinks: [
        { label: "Cutout", href: "/tools/background-remover" },
        { label: "Upscale", href: "/tools/image-upscaler" },
        { label: "Erase", href: "/tools/magic-eraser" },
        { label: "Restage", href: "/tools/change-background" },
        { label: "Watermark", href: "/tools/watermark-remover" },
      ],
      guestActions: {
        loginLabel: "Log in",
        primary: { label: "Create account", href: "/register" },
      },
      userActions: {
        workspace: { label: "Workbench", href: "/tools" },
        logoutLabel: "Log out",
        creditsLabel: "credits",
      },
    },
    footer: {
      brandName: "AITOOL Studio",
      tagline: "A sharper front door for production-ready image editing.",
      description:
        "Use one visual system for the landing site, pricing, and workbench. Keep the tool set small, focused, and easy to trust.",
      primaryLinks: [
        { label: "Home", href: "/" },
        { label: "Pricing", href: "/pricing" },
        { label: "Workspace", href: "/tools" },
      ],
      legalLinks: [
        { label: "Log in", href: "/login" },
        { label: "Register", href: "/register" },
        { label: "Background Remover", href: "/tools/background-remover" },
      ],
      socialLinks: [
        { label: "Image Upscaler", href: "/tools/image-upscaler" },
        { label: "Change Background", href: "/tools/change-background" },
        { label: "Watermark Remover", href: "/tools/watermark-remover" },
      ],
      address: "Built for ecommerce teams, designers, and lean content studios.",
      copyright: "© 2026 AITOOL Studio. All rights reserved.",
    },
    home: {
      seo: {
        title: "Image AI Platform for Cleanup, Upscaling, and Background Change",
        description:
          "A premium image AI landing site with five focused tools for background removal, upscaling, cleanup, background change, and watermark repair.",
        keywords: ["image ai", "background remover", "image upscaler", "magic eraser", "change background"],
        path: "/",
        image: sharedImages.home,
      },
      hero: {
        eyebrow: "AI IMAGE STUDIO",
        title: "Industrial-grade image tools with a cleaner, calmer front end",
        subtitle:
          "Use the landing page to understand the workflow. Use the workspace to upload, run, compare, and download production-ready results.",
        primaryCta: { label: "Open workspace", href: "/tools" },
        secondaryCta: { label: "See pricing", href: "/pricing" },
        trustLine: "Five public image tools. One shared workbench. A darker V0-style product surface from top to bottom.",
        badges: ["Background cutout", "4x upscale", "Magic erase", "Scene restage", "Watermark cleanup"],
        visual: {
          eyebrow: "Preview stage",
          title: "A hero stage that sells the result before the user opens the workbench",
          description:
            "The landing page stays cinematic and controlled. The actual upload and execution flow starts only inside the workspace.",
          prompt: "Clean studio product image with sharper edges, brighter lighting, and a premium output finish.",
          chips: ["Image-first", "Glass layers", "Bento rhythm"],
          note: "This is a product site first, and a working tool surface second.",
        },
      },
      capabilitySections: [
        {
          id: "cleanup",
          label: "Clean Up",
          title: "Remove noise, clutter, and weak edges without opening a heavy editor",
          description: "Use focused cleanup tools when the fastest path is a cleaner image rather than a full creative workflow.",
          points: ["Background remover", "Magic eraser", "Watermark review"],
          cta: { label: "Explore cleanup", href: "/tools/background-remover" },
        },
        {
          id: "enhance",
          label: "Enhance",
          title: "Recover detail from low-resolution images before they go back into circulation",
          description: "Upscaling is kept narrow on purpose: choose the scale, compare the result, and export the sharper file.",
          points: ["2x and 4x", "Sharper texture", "Faster review"],
          cta: { label: "Open upscaler", href: "/tools/image-upscaler" },
        },
        {
          id: "restage",
          label: "Restage",
          title: "Put the subject into a better scene for ecommerce and campaign work",
          description: "Background change is treated like a premium production step, not a noisy design playground.",
          points: ["Studio scenes", "Lifestyle scenes", "Prompt-guided"],
          cta: { label: "Restage an image", href: "/tools/change-background" },
        },
      ],
      workspaceTeaser: {
        eyebrow: "UNIFIED WORKBENCH",
        title: "One workbench keeps all five image jobs in the same system",
        description:
          "The landing page is where people understand the promise. The workbench is where they actually upload images, run jobs, and review results.",
        primaryCta: { label: "Go to workbench", href: "/tools" },
        secondaryCta: { label: "Create account", href: "/register" },
        stats: [
          { value: "5", label: "Focused tools" },
          { value: "2", label: "Languages" },
          { value: "1", label: "Visual system" },
        ],
      },
      toolGrid: {
        eyebrow: "TOOL SET",
        title: "A compact product set is easier to understand and easier to trust",
        description: "Each tool has one job, one workspace page, and one short path from upload to download.",
      },
      examples: {
        eyebrow: "OUTPUT EXAMPLES",
        title: "A small example set is enough when the product story is clear",
        description: "Keep the examples static, premium, and short. They should support the decision, not become a content feed.",
        items: [
          { title: "Catalog cutout", description: "Remove the background and export a cleaner transparent asset for product cards.", tag: "Cleanup" },
          { title: "Detail rescue", description: "Upscale a softer image so it can return to a PDP, ad set, or social launch.", tag: "Enhance" },
          { title: "Scene refresh", description: "Place a product into a brighter premium setup for campaigns and storefronts.", tag: "Restage" },
        ],
      },
      bottomCta: {
        eyebrow: "READY TO WORK",
        title: "Open the workbench and choose the image job that matters now",
        description: "The front page stays elegant. The workbench does the real production work.",
        primaryCta: { label: "Open workspace", href: "/tools" },
        secondaryCta: { label: "Compare plans", href: "/pricing" },
      },
    },
    pricing: {
      seo: {
        title: "Pricing for the Image AI Workbench",
        description:
          "Compare free, pro, and business plans for the image AI workbench with background removal, upscaling, cleanup, and scene tools.",
        keywords: ["image ai pricing", "workbench pricing", "background remover pricing", "image editing saas"],
        path: "/pricing",
        image: sharedImages.pricing,
      },
      hero: {
        eyebrow: "PRICING",
        title: "Simple pricing for repeatable image production",
        description: "Start free, scale only when the image volume grows, and keep the plan story as clean as the product story.",
        monthlyLabel: "Monthly",
        yearlyLabel: "Yearly",
        savingsLabel: "Save 20%",
        note: "All plans include the same five public image tools. Higher tiers unlock more monthly capacity and faster processing.",
      },
      plans: [
        {
          name: "Starter",
          description: "For light weekly cleanup and evaluation.",
          price: { monthly: 0, yearly: 0, unit: "/month" },
          features: ["30 images per month", "All 5 public tools", "Single-user workspace", "Basic history"],
          cta: { label: "Start free", href: "/register" },
        },
        {
          name: "Pro",
          description: "For creators, stores, and small teams shipping often.",
          price: { monthly: 99, yearly: 79, unit: "/month" },
          features: ["500 images per month", "Priority processing", "4x upscale support", "Longer result retention", "Team billing"],
          cta: { label: "Start Pro", href: "/register" },
          highlighted: true,
          badge: "Most popular",
        },
        {
          name: "Business",
          description: "For larger image pipelines and shared production workflows.",
          price: { monthly: 499, yearly: 399, unit: "/month" },
          features: ["Unlimited image jobs", "Shared workspace controls", "Priority support", "Usage reporting", "Procurement support"],
          cta: { label: "Contact sales", href: "/register" },
        },
      ],
      faq: {
        eyebrow: "FAQ",
        title: "Short answers before teams commit",
        description: "Keep the pricing page practical and product-first.",
        items: [
          {
            question: "Do all plans include the same five tools?",
            answer: "Yes. The main difference is monthly image volume, priority capacity, and team support.",
          },
          {
            question: "Can I start free and upgrade later?",
            answer: "Yes. The free tier is designed for low-risk validation before the workflow scales.",
          },
          {
            question: "Does the workbench change after an upgrade?",
            answer: "No. The workbench stays consistent so the learning curve does not reset.",
          },
        ],
      },
      bottomCta: {
        eyebrow: "NEXT STEP",
        title: "Choose a plan, then move straight into the workbench",
        description: "Pricing stays short so the user can get back to the real tool surface faster.",
        primaryCta: { label: "Create account", href: "/register" },
        secondaryCta: { label: "Open workspace", href: "/tools" },
      },
    },
    workspaceHome: {
      seo: {
        title: "Image AI Workbench",
        description: "Open the shared image AI workbench and choose from five focused tools for cleanup, upscaling, background change, and watermark repair.",
        keywords: ["image ai workbench", "ai tools workspace", "background remover workspace", "image cleanup workspace"],
        path: "/tools",
        image: sharedImages.tools,
      },
      hero: {
        eyebrow: "WORKBENCH",
        title: "A single V0-style workbench for all five image jobs",
        description: "Choose the mode first, then move into a focused upload-and-result workflow without extra clutter.",
        primaryCta: { label: "Start with cutout", href: "/tools/background-remover" },
        secondaryCta: { label: "Create account", href: "/register" },
        recommendationEyebrow: "Recommended flow",
        recommendationTitle: "Cutout first, then restage or sharpen when needed",
        recommendationDescription: "Most commerce teams start by cleaning the subject, then move into upscaling or scene change only when the asset needs it.",
        recommendationTags: ["Fast setup", "Shared results", "Simple review"],
      },
      modeSection: {
        eyebrow: "MODES",
        title: "Five focused tools keep the workbench readable",
        description: "Every mode is purpose-built. There is no generic AI toolbox to decode before work can begin.",
      },
      quickStart: {
        eyebrow: "QUICK START",
        title: "The path is always upload, run, compare, download",
        description: "The workbench is designed to feel procedural and calm.",
        steps: [
          "Choose the tool that matches the image problem.",
          "Upload one image and add only the minimum extra instruction.",
          "Review the result and download the strongest output.",
        ],
      },
      examples: {
        eyebrow: "REFERENCE",
        title: "A few reference jobs are enough for orientation",
        description: "The workbench should feel like software, not like a content feed.",
        items: [
          { title: "Product cutout", description: "Use cutout for cleaner SKUs, packs, and transparent exports.", tag: "Cutout" },
          { title: "PDP rescue", description: "Upscale a softer asset before it goes back into rotation.", tag: "Enhance" },
          { title: "Object cleanup", description: "Remove a distraction and keep the image focused on the subject.", tag: "Erase" },
        ],
      },
      bottomCta: {
        eyebrow: "READY TO RUN",
        title: "Open a tool, upload one image, and keep the next step obvious",
        description: "The interface stays dark, compact, and production-minded from the first click onward.",
        primaryCta: { label: "Open cutout", href: "/tools/background-remover" },
        secondaryCta: { label: "View pricing", href: "/pricing" },
      },
      fallbackEmptyState: "No public image tools are available right now.",
    },
    tools: imageToolContent.en,
    execution: {
      inputTitle: "Input",
      promptPlaceholder: "Describe the result you want.",
      promptHint: "Keep the instruction short and visual.",
      submitIdle: "Run tool",
      submitRunning: "Processing",
      outputWaiting: "Your output will appear here after the job finishes.",
      insightTitle: "Execution details",
      usageSummary: (inputTokens: number, outputTokens: number) =>
        formatLocaleTemplate(localeMessageTemplates.en.usageSummary, {
          inputTokens,
          outputTokens,
        }),
      metricLabels: {
        requestId: "Request",
        latency: "Latency",
        usage: "Usage",
        provider: "Provider",
      },
      messages: {
        loginRequired: "Log in before running the tool.",
        requestFailed: (status: number) =>
          formatLocaleTemplate(localeMessageTemplates.en.requestFailed, {
            status,
          }),
        parseError: "Could not read the streamed response.",
      },
    },
    auth: {
      login: {
        seo: {
          title: "Log in",
          description: "Log in to the image AI workbench and continue running cutout, upscale, cleanup, and scene tools.",
          keywords: ["image ai login", "workspace login", "tool login"],
          path: "/login",
          image: sharedImages.auth,
        },
        title: "Log in",
        subtitle: "Return to your workspace, your recent outputs, and your focused image jobs.",
        panelEyebrow: "WORKBENCH ACCESS",
        panelTitle: "Authentication should feel like part of the same premium product",
        panelDescription: "Keep the page calm, dark, and short so the user reaches the workbench faster.",
        panelBullets: ["Locale stays intact after sign-in.", "Users return to the shared workbench.", "The visual system matches the landing and workspace."],
        switchPrompt: "Need an account?",
        switchCta: { label: "Create one", href: "/register" },
        form: {
          nameLabel: "Name",
          emailLabel: "Email",
          passwordLabel: "Password",
          errorMessage: "Authentication failed. Please try again.",
          submitIdle: "Log in",
          submitSubmitting: "Signing in...",
        },
      },
      register: {
        seo: {
          title: "Register",
          description: "Create an account, then move directly into the image AI workbench for cleanup, upscaling, and scene work.",
          keywords: ["image ai register", "workspace signup", "create account"],
          path: "/register",
          image: sharedImages.auth,
        },
        title: "Create account",
        subtitle: "A short registration flow so the user can enter the workspace without friction.",
        panelEyebrow: "START FAST",
        panelTitle: "The quietest page in the system should be the account entry page",
        panelDescription: "No extra storytelling is needed here. The goal is a smooth path into the workbench.",
        panelBullets: ["Locale stays intact after sign-up.", "New users land in the same workbench.", "The visual system stays consistent across all public pages."],
        switchPrompt: "Already have an account?",
        switchCta: { label: "Log in", href: "/login" },
        form: {
          nameLabel: "Name",
          emailLabel: "Email",
          passwordLabel: "Password",
          errorMessage: "Authentication failed. Please try again.",
          submitIdle: "Create account",
          submitSubmitting: "Creating account...",
        },
      },
    },
    common: {
      languageSwitchLabel: "Language",
      localeLabel: "English",
      homeLabel: "Home",
      pricingLabel: "Pricing",
      toolsBreadcrumb: "Tools",
      workspaceLabel: "Workbench",
      examplesLabel: "Examples",
      categoryLabel: "Category",
      modelLabel: "Model",
      statusLabel: "Status",
      activeLabel: "Live",
      inactiveLabel: "Paused",
      syncedFromBackend: (count: number) =>
        formatLocaleTemplate(localeMessageTemplates.en.syncedFromBackend, {
          count,
        }),
    },
  },
  "zh-CN": {
    locale: "zh-CN",
    htmlLang: "zh-CN",
    titleTemplate: "%s | AITOOL Studio",
    landingHeader: {
      mobileMenuToggleLabel: "切换导航",
      brandName: "AITOOL Studio",
      brandTagline: "图片 AI 系统",
      navLinks: [
        { label: "功能", href: "/#features" },
        { label: "工具", href: "/#image-tools" },
        { label: "价格", href: "/pricing" },
        { label: "工作台", href: "/tools" },
      ],
      guestActions: {
        loginLabel: "登录",
        primary: { label: "立即开始", href: "/tools" },
      },
      userActions: {
        workspace: { label: "打开工作台", href: "/tools" },
        logoutLabel: "退出登录",
        creditsLabel: "积分",
      },
    },
    workbenchHeader: {
      mobileMenuToggleLabel: "切换工作台导航",
      brandName: "AITOOL Studio",
      homeLink: { label: "首页", href: "/" },
      pricingLink: { label: "价格", href: "/pricing" },
      toolLinks: [
        { label: "抠图", href: "/tools/background-remover" },
        { label: "放大", href: "/tools/image-upscaler" },
        { label: "消除", href: "/tools/magic-eraser" },
        { label: "换背景", href: "/tools/change-background" },
        { label: "去水印", href: "/tools/watermark-remover" },
      ],
      guestActions: {
        loginLabel: "登录",
        primary: { label: "注册账号", href: "/register" },
      },
      userActions: {
        workspace: { label: "工作台", href: "/tools" },
        logoutLabel: "退出登录",
        creditsLabel: "积分",
      },
    },
    footer: {
      brandName: "AITOOL Studio",
      tagline: "为生产级图片处理准备的更干净入口。",
      description: "首页、价格页和工作台统一使用一套 V0 风格视觉语言，工具集保持克制、清晰、可信。",
      primaryLinks: [
        { label: "首页", href: "/" },
        { label: "价格", href: "/pricing" },
        { label: "工作台", href: "/tools" },
      ],
      legalLinks: [
        { label: "登录", href: "/login" },
        { label: "注册", href: "/register" },
        { label: "背景移除", href: "/tools/background-remover" },
      ],
      socialLinks: [
        { label: "图像放大", href: "/tools/image-upscaler" },
        { label: "换背景", href: "/tools/change-background" },
        { label: "去水印", href: "/tools/watermark-remover" },
      ],
      address: "服务电商团队、设计团队与轻量内容工作流。",
      copyright: "© 2026 AITOOL Studio。保留所有权利。",
    },
    home: {
      seo: {
        title: "图片 AI 平台：抠图、放大、局部消除与换背景",
        description: "一个更克制、更高级的图片 AI 站点，只保留五个聚焦工具：背景移除、图像放大、魔法橡皮擦、换背景、去水印。",
        keywords: ["图片AI", "背景移除", "图像放大", "魔法橡皮擦", "换背景"],
        path: "/",
        image: sharedImages.home,
      },
      hero: {
        eyebrow: "AI 图片工作系统",
        title: "用更安静的前端，承载更稳定的图片生产流程",
        subtitle: "首页负责展示结果与能力，真正的上传、执行、对比和下载都在统一工作台里完成。",
        primaryCta: { label: "打开工作台", href: "/tools" },
        secondaryCta: { label: "查看价格", href: "/pricing" },
        trustLine: "5 个公开图片工具，1 个统一工作台，整站统一为更接近 V0 的深色工业感视觉。",
        badges: ["背景移除", "4 倍放大", "魔法消除", "换背景", "去水印"],
        visual: {
          eyebrow: "预览舞台",
          title: "先把结果感建立起来，再把用户送进工作台",
          description: "首页保持更有舞台感、更克制的展示方式，真正的执行只在工作台中发生。",
          prompt: "高级影棚商品图，边缘更干净，光线更明亮，整体更有商业完成度。",
          chips: ["图片优先", "玻璃拟态", "Bento 节奏"],
          note: "首页首先是品牌入口，其次才是产品通道。",
        },
      },
      capabilitySections: [
        {
          id: "cleanup",
          label: "Clean Up",
          title: "在不打开重型编辑器的前提下，直接清理图片里的杂质与边缘问题",
          description: "当目标只是把图片变干净时，聚焦型工具比复杂编辑器更快也更稳。",
          points: ["背景移除", "魔法橡皮擦", "去水印评估"],
          cta: { label: "查看清理工具", href: "/tools/background-remover" },
        },
        {
          id: "enhance",
          label: "Enhance",
          title: "先把低清图片救回来，再重新进入商品页、投放页或品牌物料",
          description: "图像放大保持极窄路径：选择倍率、查看结果、直接导出。",
          points: ["2 倍与 4 倍", "细节更清楚", "结果更易判断"],
          cta: { label: "打开放大工具", href: "/tools/image-upscaler" },
        },
        {
          id: "restage",
          label: "Restage",
          title: "把主体放进更合适的场景里，为电商和营销物料服务",
          description: "换背景被定义为高级生产步骤，而不是泛创意画布。",
          points: ["影棚场景", "生活方式场景", "提示词可控"],
          cta: { label: "立即换背景", href: "/tools/change-background" },
        },
      ],
      workspaceTeaser: {
        eyebrow: "统一工作台",
        title: "一个工作台，承接全部五个图片任务",
        description: "首页用来说明产品价值，工作台用来真正上传图片、运行任务、比较结果并下载。",
        primaryCta: { label: "进入工作台", href: "/tools" },
        secondaryCta: { label: "注册账号", href: "/register" },
        stats: [
          { value: "5", label: "聚焦工具" },
          { value: "2", label: "双语版本" },
          { value: "1", label: "统一视觉系统" },
        ],
      },
      toolGrid: {
        eyebrow: "工具集合",
        title: "克制的产品集合，更容易理解，也更容易建立信任",
        description: "每个工具只做一件事，每个工具只有一个工作台页，从上传到下载路径更短。",
      },
      examples: {
        eyebrow: "输出参考",
        title: "案例不需要太多，只要足够建立判断",
        description: "静态、克制、偏结果导向的案例就够了，不需要做成内容社区。",
        items: [
          { title: "商品抠图", description: "移除背景并导出更干净的透明素材，适合商品卡与主图。", tag: "清理" },
          { title: "低清修复", description: "把偏糊的旧素材救回来，再投入商品页、广告页或社媒。", tag: "增强" },
          { title: "场景重置", description: "把主体放进更高级的场景里，用于活动、店铺与品牌展示。", tag: "场景" },
        ],
      },
      bottomCta: {
        eyebrow: "准备开始",
        title: "打开工作台，直接处理当前最重要的图片任务",
        description: "首页保持优雅，真正的生产动作留在工作台完成。",
        primaryCta: { label: "打开工作台", href: "/tools" },
        secondaryCta: { label: "对比方案", href: "/pricing" },
      },
    },
    pricing: {
      seo: {
        title: "图片 AI 工作台价格",
        description: "查看图片 AI 工作台的免费版、专业版与企业版价格，覆盖抠图、放大、清理与换背景。",
        keywords: ["图片AI价格", "工作台价格", "抠图价格", "AI图片工具套餐"],
        path: "/pricing",
        image: sharedImages.pricing,
      },
      hero: {
        eyebrow: "价格",
        title: "为可重复的图片生产流程准备的清晰定价",
        description: "先免费试，再按图片量和团队规模扩展，不把价格页写成一大段销售文案。",
        monthlyLabel: "月付",
        yearlyLabel: "年付",
        savingsLabel: "省 20%",
        note: "所有方案都包含相同的五个公开图片工具，区别主要在每月处理量、优先级和团队能力。",
      },
      plans: [
        {
          name: "Starter",
          description: "适合轻量试用和每周少量图片处理。",
          price: { monthly: 0, yearly: 0, unit: "/月" },
          features: ["每月 30 张图片", "5 个公开工具", "单人工作台", "基础历史记录"],
          cta: { label: "免费开始", href: "/register" },
        },
        {
          name: "Pro",
          description: "适合创作者、电商店铺和高频营销团队。",
          price: { monthly: 99, yearly: 79, unit: "/月" },
          features: ["每月 500 张图片", "优先处理", "支持 4 倍放大", "更长结果保留", "团队结算"],
          cta: { label: "开启 Pro", href: "/register" },
          highlighted: true,
          badge: "最受欢迎",
        },
        {
          name: "Business",
          description: "适合更大规模的图片生产与协作需求。",
          price: { monthly: 499, yearly: 399, unit: "/月" },
          features: ["无限图片任务", "共享工作台控制", "优先支持", "用量报表", "采购支持"],
          cta: { label: "联系销售", href: "/register" },
        },
      ],
      faq: {
        eyebrow: "常见问题",
        title: "在付费前，把关键问题说清楚就够了",
        description: "价格页应该实用、简洁、产品导向。",
        items: [
          {
            question: "所有方案都包含同样的五个工具吗？",
            answer: "是的。主要区别在于每月图片量、优先处理能力和团队协作支持。",
          },
          {
            question: "可以先免费试用再升级吗？",
            answer: "可以。免费版就是用来低风险验证工作台流程的。",
          },
          {
            question: "升级后工作台会变吗？",
            answer: "不会。工作台结构保持一致，避免团队重新学习。",
          },
        ],
      },
      bottomCta: {
        eyebrow: "下一步",
        title: "选好方案后，直接进入工作台开始处理图片",
        description: "价格页保持短小，让用户更快回到真正的工具界面。",
        primaryCta: { label: "注册账号", href: "/register" },
        secondaryCta: { label: "打开工作台", href: "/tools" },
      },
    },
    workspaceHome: {
      seo: {
        title: "图片 AI 工作台",
        description: "打开统一图片 AI 工作台，使用五个聚焦工具完成清理、放大、换背景与去水印。",
        keywords: ["图片AI工作台", "AI工具工作台", "背景移除工作台", "图片清理工作台"],
        path: "/tools",
        image: sharedImages.tools,
      },
      hero: {
        eyebrow: "工作台",
        title: "一个更像产品软件的工作台，承接全部五个图片任务",
        description: "先选择模式，再进入聚焦型上传与结果工作流，不让无关信息抢路径。",
        primaryCta: { label: "从抠图开始", href: "/tools/background-remover" },
        secondaryCta: { label: "注册账号", href: "/register" },
        recommendationEyebrow: "推荐路径",
        recommendationTitle: "先清主体，再考虑放大或换背景",
        recommendationDescription: "多数电商图片都会先做主体清理，再看是否需要提高清晰度或切换场景。",
        recommendationTags: ["启动更快", "结果统一", "判断更轻"],
      },
      modeSection: {
        eyebrow: "模式",
        title: "五个聚焦工具，让工作台更像真正的软件而不是杂糅的 AI 页面",
        description: "每个模式都只解决一类图片问题，不需要先学习一个泛化工具箱。",
      },
      quickStart: {
        eyebrow: "快速开始",
        title: "路径始终是上传、执行、比较、下载",
        description: "工作台应该像流程工具，而不是内容页。",
        steps: [
          "先选中与你的图片问题最接近的工具模式。",
          "上传一张图片，只填写最必要的信息。",
          "查看结果后直接下载，不增加额外跳转。",
        ],
      },
      examples: {
        eyebrow: "参考任务",
        title: "少量参考任务足以帮助用户定位",
        description: "工作台更像软件界面，不应该变成内容流。",
        items: [
          { title: "商品抠图", description: "用抠图获得更干净的 SKU 图和透明底素材。", tag: "抠图" },
          { title: "详情页修复", description: "把偏糊的旧图救回来，再放回商品详情页。", tag: "增强" },
          { title: "局部清理", description: "移除干扰物，让主体重新成为画面核心。", tag: "消除" },
        ],
      },
      bottomCta: {
        eyebrow: "开始执行",
        title: "打开一个工具，上传一张图片，让下一步始终明确",
        description: "从第一屏到结果页，界面都保持深色、克制、偏生产工具的气质。",
        primaryCta: { label: "打开抠图", href: "/tools/background-remover" },
        secondaryCta: { label: "查看价格", href: "/pricing" },
      },
      fallbackEmptyState: "当前没有可公开访问的图片工具。",
    },
    tools: imageToolContent["zh-CN"],
    execution: {
      inputTitle: "输入",
      promptPlaceholder: "描述你想要的结果。",
      promptHint: "尽量保持指令简短且画面化。",
      submitIdle: "运行工具",
      submitRunning: "处理中",
      outputWaiting: "任务完成后，结果会显示在这里。",
      insightTitle: "执行信息",
      usageSummary: (inputTokens: number, outputTokens: number) =>
        formatLocaleTemplate(localeMessageTemplates["zh-CN"].usageSummary, {
          inputTokens,
          outputTokens,
        }),
      metricLabels: {
        requestId: "请求",
        latency: "耗时",
        usage: "用量",
        provider: "供应商",
      },
      messages: {
        loginRequired: "登录后才能运行该工具。",
        requestFailed: (status: number) =>
          formatLocaleTemplate(localeMessageTemplates["zh-CN"].requestFailed, {
            status,
          }),
        parseError: "无法解析流式响应。",
      },
    },
    auth: {
      login: {
        seo: {
          title: "登录",
          description: "登录图片 AI 工作台，继续处理抠图、放大、局部消除与换背景任务。",
          keywords: ["图片AI登录", "工作台登录", "工具登录"],
          path: "/login",
          image: sharedImages.auth,
        },
        title: "登录",
        subtitle: "回到你的工作台、最近结果和当前图片任务。",
        panelEyebrow: "工作台访问",
        panelTitle: "认证页也应该像同一个高级产品的一部分",
        panelDescription: "保持页面安静、深色、简洁，让用户更快回到工作台。",
        panelBullets: ["登录后保留当前语言。", "用户会回到统一工作台。", "视觉语言与首页和工作台保持一致。"],
        switchPrompt: "还没有账号？",
        switchCta: { label: "立即注册", href: "/register" },
        form: {
          nameLabel: "姓名",
          emailLabel: "邮箱",
          passwordLabel: "密码",
          errorMessage: "认证失败，请重试。",
          submitIdle: "登录",
          submitSubmitting: "登录中...",
        },
      },
      register: {
        seo: {
          title: "注册",
          description: "创建账号后直接进入图片 AI 工作台，开始抠图、放大、清理和换背景。",
          keywords: ["图片AI注册", "工作台注册", "创建账号"],
          path: "/register",
          image: sharedImages.auth,
        },
        title: "创建账号",
        subtitle: "保持注册流程足够短，让用户更快进入工作台。",
        panelEyebrow: "快速开始",
        panelTitle: "系统里最安静的一页，应该就是账号入口页",
        panelDescription: "这里不需要额外讲故事，只需要顺滑地把用户带进工作台。",
        panelBullets: ["注册后保留当前语言。", "新用户统一进入工作台。", "首页、价格页和工具页共享同一套视觉系统。"],
        switchPrompt: "已经有账号？",
        switchCta: { label: "去登录", href: "/login" },
        form: {
          nameLabel: "姓名",
          emailLabel: "邮箱",
          passwordLabel: "密码",
          errorMessage: "认证失败，请重试。",
          submitIdle: "创建账号",
          submitSubmitting: "创建中...",
        },
      },
    },
    common: {
      languageSwitchLabel: "语言",
      localeLabel: "中文",
      homeLabel: "首页",
      pricingLabel: "价格",
      toolsBreadcrumb: "工具",
      workspaceLabel: "工作台",
      examplesLabel: "案例",
      categoryLabel: "分类",
      modelLabel: "模型",
      statusLabel: "状态",
      activeLabel: "可用",
      inactiveLabel: "暂停",
      syncedFromBackend: (count: number) =>
        formatLocaleTemplate(localeMessageTemplates["zh-CN"].syncedFromBackend, {
          count,
        }),
    },
  },
} satisfies Record<"en" | "zh-CN", LocaleMessages>;

function buildFrLocaleMessages(base: LocaleMessages): LocaleMessages {
  return {
    ...base,
    locale: "fr",
    htmlLang: "fr",
    home: {
      ...base.home,
      workspaceTeaser: {
        ...base.home.workspaceTeaser,
        stats: [
          { value: "5", label: "Focused tools" },
          { value: "4", label: "Languages" },
          { value: "1", label: "Visual system" },
        ],
      },
    },
    tools: imageToolContent.fr,
    execution: {
      ...base.execution,
      usageSummary: (inputTokens: number, outputTokens: number) =>
        formatLocaleTemplate(localeMessageTemplates.fr.usageSummary, {
          inputTokens,
          outputTokens,
        }),
      messages: {
        ...base.execution.messages,
        requestFailed: (status: number) =>
          formatLocaleTemplate(localeMessageTemplates.fr.requestFailed, {
            status,
          }),
      },
    },
    common: {
      ...base.common,
      languageSwitchLabel: "Langue",
      localeLabel: "Français",
      homeLabel: "Accueil",
      pricingLabel: "Tarifs",
      toolsBreadcrumb: "Outils",
      workspaceLabel: "Espace",
      examplesLabel: "Exemples",
      categoryLabel: "Catégorie",
      modelLabel: "Modèle",
      statusLabel: "Statut",
      activeLabel: "Actif",
      inactiveLabel: "Pause",
      syncedFromBackend: (count: number) =>
        formatLocaleTemplate(localeMessageTemplates.fr.syncedFromBackend, {
          count,
        }),
    },
  };
}

function buildEsLocaleMessages(base: LocaleMessages): LocaleMessages {
  return {
    ...base,
    locale: "es",
    htmlLang: "es",
    home: {
      ...base.home,
      workspaceTeaser: {
        ...base.home.workspaceTeaser,
        stats: [
          { value: "5", label: "Focused tools" },
          { value: "4", label: "Languages" },
          { value: "1", label: "Visual system" },
        ],
      },
    },
    tools: imageToolContent.es,
    execution: {
      ...base.execution,
      usageSummary: (inputTokens: number, outputTokens: number) =>
        formatLocaleTemplate(localeMessageTemplates.es.usageSummary, {
          inputTokens,
          outputTokens,
        }),
      messages: {
        ...base.execution.messages,
        requestFailed: (status: number) =>
          formatLocaleTemplate(localeMessageTemplates.es.requestFailed, {
            status,
          }),
      },
    },
    common: {
      ...base.common,
      languageSwitchLabel: "Idioma",
      localeLabel: "Español",
      homeLabel: "Inicio",
      pricingLabel: "Precios",
      toolsBreadcrumb: "Herramientas",
      workspaceLabel: "Workspace",
      examplesLabel: "Ejemplos",
      categoryLabel: "Categoría",
      modelLabel: "Modelo",
      statusLabel: "Estado",
      activeLabel: "Activo",
      inactiveLabel: "Pausado",
      syncedFromBackend: (count: number) =>
        formatLocaleTemplate(localeMessageTemplates.es.syncedFromBackend, {
          count,
        }),
    },
  };
}

/**
 * 四语上线采用“中英底座 + 法西派生”的方式：
 * 1. 先保证路由、SEO、类型和请求链路完整闭环；
 * 2. 法语/西语在后续可逐条替换为人工校对文案，不影响调用方。
 */
const localeMessages: Record<Locale, LocaleMessages> = {
  ...baseLocaleMessages,
  fr: buildFrLocaleMessages(baseLocaleMessages.en),
  es: buildEsLocaleMessages(baseLocaleMessages.en),
};

export function getLocaleMessages(locale: Locale): LocaleMessages {
  return localeMessages[locale];
}

export function getToolMarketingEntry(locale: Locale, slug: string): ToolWorkbenchContent | null {
  return localeMessages[locale].tools[slug] ?? null;
}
