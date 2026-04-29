import type { Locale as LocaleCode } from "@/i18n/locales";

export type Locale = LocaleCode;

export interface LocaleLink {
  label: string;
  href: string;
}

export interface SeoEntry {
  title: string;
  description: string;
  keywords: string[];
  path: string;
  image: string;
}

export interface SectionIntro {
  eyebrow: string;
  title: string;
  description: string;
}

export interface HeroStat {
  value: string;
  label: string;
}

export interface ToolDirectoryCardCopy {
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  tags: string[];
}

export interface LandingHeaderContent {
  mobileMenuToggleLabel: string;
  brandName: string;
  brandTagline: string;
  navLinks: LocaleLink[];
  guestActions: {
    loginLabel: string;
    primary: LocaleLink;
  };
  userActions: {
    workspace: LocaleLink;
    logoutLabel: string;
    creditsLabel: string;
  };
}

export interface WorkbenchHeaderContent {
  mobileMenuToggleLabel: string;
  brandName: string;
  homeLink: LocaleLink;
  pricingLink: LocaleLink;
  toolLinks: LocaleLink[];
  guestActions: {
    loginLabel: string;
    primary: LocaleLink;
  };
  userActions: {
    workspace: LocaleLink;
    logoutLabel: string;
    creditsLabel: string;
  };
}

export interface FooterContent {
  brandName: string;
  tagline: string;
  description: string;
  primaryLinks: LocaleLink[];
  legalLinks: LocaleLink[];
  socialLinks: LocaleLink[];
  address: string;
  copyright: string;
}

export interface BottomCtaContent {
  eyebrow: string;
  title: string;
  description: string;
  primaryCta: LocaleLink;
  secondaryCta: LocaleLink;
}

export interface HomeHeroVisualContent {
  eyebrow: string;
  title: string;
  description: string;
  prompt: string;
  chips: string[];
  note: string;
}

export interface HomeCapabilityItem {
  id: string;
  label: string;
  title: string;
  description: string;
  points: string[];
  cta: LocaleLink;
}

export interface HomeExampleCard {
  title: string;
  description: string;
  tag: string;
}

export interface HomePageContent {
  seo: SeoEntry;
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: LocaleLink;
    secondaryCta: LocaleLink;
    trustLine: string;
    badges: string[];
    visual: HomeHeroVisualContent;
  };
  capabilitySections: HomeCapabilityItem[];
  workspaceTeaser: SectionIntro & {
    primaryCta: LocaleLink;
    secondaryCta: LocaleLink;
    stats: HeroStat[];
  };
  toolGrid: SectionIntro;
  examples: SectionIntro & {
    items: HomeExampleCard[];
  };
  bottomCta: BottomCtaContent;
}

export interface PricingPlan {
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

export interface PricingPageContent {
  seo: SeoEntry;
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    monthlyLabel: string;
    yearlyLabel: string;
    savingsLabel: string;
    note: string;
  };
  plans: PricingPlan[];
  faq: SectionIntro & {
    items: FaqEntry[];
  };
  bottomCta: BottomCtaContent;
}

export interface WorkspaceHomeContent {
  seo: SeoEntry;
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    primaryCta: LocaleLink;
    secondaryCta: LocaleLink;
    recommendationEyebrow: string;
    recommendationTitle: string;
    recommendationDescription: string;
    recommendationTags: string[];
  };
  modeSection: SectionIntro;
  quickStart: SectionIntro & {
    steps: string[];
  };
  examples: SectionIntro & {
    items: HomeExampleCard[];
  };
  bottomCta: BottomCtaContent;
  fallbackEmptyState: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface ToolWorkbenchContent {
  seo: SeoEntry;
  breadcrumbLabel: string;
  card: ToolDirectoryCardCopy;
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    primaryCta: LocaleLink;
    secondaryCta: LocaleLink;
    supportingPoints: string[];
    previewEyebrow: string;
    previewTitle: string;
    previewDescription: string;
    previewTags: string[];
  };
  workspace: {
    eyebrow: string;
    title: string;
    description: string;
  };
  faq: SectionIntro & {
    items: FaqEntry[];
  };
  relatedTools: SectionIntro & {
    cta: LocaleLink;
    slugs: string[];
  };
}

export type ToolMarketingEntry = ToolWorkbenchContent;
export type ToolDirectoryContent = WorkspaceHomeContent;

export interface ToolExecutionCopy {
  inputTitle: string;
  promptPlaceholder: string;
  promptHint: string;
  submitIdle: string;
  submitRunning: string;
  outputWaiting: string;
  insightTitle: string;
  usageSummary: (inputTokens: number, outputTokens: number) => string;
  metricLabels: {
    requestId: string;
    latency: string;
    usage: string;
    provider: string;
  };
  messages: {
    loginRequired: string;
    requestFailed: (status: number) => string;
    parseError: string;
  };
}

export interface AuthPageContent {
  seo: SeoEntry;
  title: string;
  subtitle: string;
  panelEyebrow: string;
  panelTitle: string;
  panelDescription: string;
  panelBullets: string[];
  switchPrompt: string;
  switchCta: LocaleLink;
  form: {
    nameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    errorMessage: string;
    submitIdle: string;
    submitSubmitting: string;
  };
}

export interface LocaleMessages {
  locale: Locale;
  htmlLang: string;
  titleTemplate: string;
  landingHeader: LandingHeaderContent;
  workbenchHeader: WorkbenchHeaderContent;
  footer: FooterContent;
  home: HomePageContent;
  pricing: PricingPageContent;
  workspaceHome: WorkspaceHomeContent;
  tools: Record<string, ToolWorkbenchContent>;
  execution: ToolExecutionCopy;
  auth: {
    login: AuthPageContent;
    register: AuthPageContent;
  };
  common: {
    languageSwitchLabel: string;
    localeLabel: string;
    homeLabel: string;
    pricingLabel: string;
    toolsBreadcrumb: string;
    workspaceLabel: string;
    examplesLabel: string;
    categoryLabel: string;
    modelLabel: string;
    statusLabel: string;
    activeLabel: string;
    inactiveLabel: string;
    syncedFromBackend: (count: number) => string;
  };
}

export interface LocalizedToolCard {
  slug: string;
  href: string;
  eyebrow: string;
  title: string;
  description: string;
  tags: string[];
  ctaLabel: string;
  isActive: boolean;
  category: string;
  creditSummary?: string;
  bestFor?: string;
}
