import type { FeatureGuideConfig, HeaderConfig, HeroConfig } from "@/types/marketing";

export const siteHeaderConfig: HeaderConfig = {
  brand: {
    en: "AITOOL Studio",
    zh: "AI 工具工作室",
  },
  announcement: {
    message: {
      en: "New creators get a 7-day Pro workspace preview.",
      zh: "新用户可领取 7 天 Pro 工作区体验。",
    },
    cta: {
      en: "Try now",
      zh: "立即体验",
      href: "/register",
    },
    dismissLabel: "关闭通知条",
  },
  primaryLinks: [
    { en: "Tools", zh: "工具中心", href: "/tools" },
    { en: "Playground", zh: "在线创作", href: "/tools/text-generator" },
  ],
  dropdowns: [
    {
      id: "features",
      label: { en: "Features", zh: "能力矩阵" },
      items: [
        {
          en: "Text Generator",
          zh: "文本生成器",
          href: "/tools/text-generator",
          description: {
            en: "Streaming writing assistant for scripts, posts, and ads.",
            zh: "流式写作助手，适合脚本、社媒与广告文案。",
          },
        },
        {
          en: "Prompt Lab",
          zh: "提示词实验室",
          href: "/tools",
          description: {
            en: "Curated prompt blocks to speed up creative iterations.",
            zh: "沉淀高质量提示词模块，加速创意迭代。",
          },
        },
      ],
    },
    {
      id: "discover",
      label: { en: "Discover", zh: "探索资源" },
      items: [
        {
          en: "Creator Workflow",
          zh: "创作者工作流",
          href: "/tools",
          description: {
            en: "From idea to final copy in one smooth workspace.",
            zh: "从灵感到成稿，一条链路完成创作闭环。",
          },
        },
        {
          en: "Usage Dashboard",
          zh: "用量看板",
          href: "/login",
          description: {
            en: "Track credits, latency, and execution quality in real time.",
            zh: "实时追踪额度、延迟与执行质量。",
          },
        },
      ],
    },
  ],
  guestCtas: {
    primary: { en: "Try online", zh: "在线体验", href: "/tools" },
    secondary: { en: "Get started", zh: "立即开始", href: "/register" },
  },
  userCtas: {
    workspace: { en: "Open workspace", zh: "进入工作台", href: "/tools" },
  },
};

export const homeHeroConfig: HeroConfig = {
  badge: {
    en: "AI Tool Suite for Modern Creators",
    zh: "面向现代创作者的 AI 工具套件",
  },
  title: {
    en: "Build Viral AI Content, Faster Than Ever",
    zh: "以 CapCut 级体验，打造你的 AI 工具网站",
  },
  subtitle: {
    en: "A streamlined AI workspace for writing, editing, and launch-ready assets in minutes.",
    zh: "把提示词、生成、优化、发布整合到一个轻量高效的创作流程中。",
  },
  primaryCta: {
    en: "Try online",
    zh: "在线体验",
    href: "/tools",
  },
  secondaryCta: {
    en: "Create account",
    zh: "注册账号",
    href: "/register",
  },
  trustLine: {
    en: "No credit card required · Streaming output · Real-time usage tracking",
    zh: "无需信用卡 · 支持流式输出 · 实时用量追踪",
  },
  metrics: [
    {
      value: "01",
      label: {
        en: "Unified tool catalog",
        zh: "统一工具目录",
      },
    },
    {
      value: "SSE",
      label: {
        en: "Live generation pipeline",
        zh: "实时生成链路",
      },
    },
    {
      value: "L2",
      label: {
        en: "Harness feedback loop",
        zh: "工程反馈闭环",
      },
    },
  ],
};

export const homeFeatureGuideConfig: FeatureGuideConfig = {
  heading: {
    en: "Smart Editor & Generator",
    zh: "智能创作与生成引擎",
  },
  description: {
    en: "Switch between capability tracks to see how each workflow accelerates your production speed.",
    zh: "在不同能力轨道间快速切换，查看每个场景如何缩短你的内容交付时间。",
  },
  cards: [
    {
      id: "video-script",
      tab: { en: "Video Script", zh: "视频脚本" },
      title: { en: "AI Script Copilot", zh: "AI 脚本副驾" },
      description: {
        en: "From one idea to complete storyboard copy with cinematic pacing and hook optimization.",
        zh: "一个想法即可生成完整分镜脚本，自动优化节奏与开场钩子。",
      },
      highlights: [
        { en: "Hook-first structure", zh: "钩子优先结构" },
        { en: "Scene-level prompts", zh: "分镜级提示词" },
        { en: "Fast rewrite loop", zh: "快速重写循环" },
      ],
      cta: { en: "Open tool", zh: "打开工具", href: "/tools/text-generator" },
    },
    {
      id: "social-copy",
      tab: { en: "Social Copy", zh: "社媒文案" },
      title: { en: "Campaign Copy Engine", zh: "营销文案引擎" },
      description: {
        en: "Generate bilingual headlines, captions, and ad copy variants for every channel.",
        zh: "快速生成中英双语标题、描述与广告文案，多渠道一键改写。",
      },
      highlights: [
        { en: "Platform-aware tone", zh: "平台语气适配" },
        { en: "Bilingual output", zh: "中英双语输出" },
        { en: "A/B copy variants", zh: "A/B 多版本文案" },
      ],
      cta: { en: "Try online", zh: "在线试用", href: "/tools" },
    },
    {
      id: "ops-observe",
      tab: { en: "Ops & Observe", zh: "运行观测" },
      title: { en: "Execution Insight", zh: "执行可观测" },
      description: {
        en: "Track request IDs, token usage, and latency to keep quality and cost in balance.",
        zh: "通过请求 ID、Token 用量和延迟指标，持续平衡质量与成本。",
      },
      highlights: [
        { en: "Request traceability", zh: "请求全链路追踪" },
        { en: "Usage snapshots", zh: "用量实时快照" },
        { en: "Structured logs", zh: "结构化日志检索" },
      ],
      cta: { en: "View dashboard", zh: "查看看板", href: "/login" },
    },
  ],
};
