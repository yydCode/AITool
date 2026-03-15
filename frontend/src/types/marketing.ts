export interface BilingualText {
  en: string;
  zh: string;
}

export interface MarketingLink extends BilingualText {
  href: string;
}

export interface HeaderDropdownItem extends MarketingLink {
  description: BilingualText;
}

export interface HeaderDropdown {
  id: string;
  label: BilingualText;
  items: HeaderDropdownItem[];
}

export interface HeaderAnnouncement {
  message: BilingualText;
  cta: MarketingLink;
  dismissLabel: string;
}

export interface HeaderConfig {
  brand: BilingualText;
  announcement: HeaderAnnouncement;
  primaryLinks: MarketingLink[];
  dropdowns: HeaderDropdown[];
  guestCtas: {
    primary: MarketingLink;
    secondary: MarketingLink;
  };
  userCtas: {
    workspace: MarketingLink;
  };
}

export interface HeroMetric {
  value: string;
  label: BilingualText;
}

export interface HeroConfig {
  badge: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  primaryCta: MarketingLink;
  secondaryCta: MarketingLink;
  trustLine: BilingualText;
  metrics: HeroMetric[];
}

export interface FeatureCard {
  id: string;
  tab: BilingualText;
  title: BilingualText;
  description: BilingualText;
  highlights: BilingualText[];
  cta: MarketingLink;
}

export interface FeatureGuideConfig {
  heading: BilingualText;
  description: BilingualText;
  cards: FeatureCard[];
}
