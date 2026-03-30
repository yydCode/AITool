import type { Metadata } from "next";
import { cookies } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { env } from "@/config/env";
import { AuthProvider } from "@/hooks/use-auth";
import { sharedFontVariables, getFontProfileClassName } from "@/i18n/fonts";
import { getLocaleDefinition, enabledLocales } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import {
  getThemeBootstrapScript,
  normalizeThemeMode,
  THEME_COOKIE_NAME,
  ThemeMode,
} from "@/lib/theme";

import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: "AITOOL Studio",
  description: "AITOOL Studio",
  icons: {
    icon: "/favicon.ico",
  },
};

export function generateStaticParams() {
  return enabledLocales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * 多语种根布局。
 *
 * 这里统一完成：
 * 1. 校验 locale 是否启用，避免未开放语言误入路由。
 * 2. 把 locale 注册进 `next-intl` 的 request 上下文。
 * 3. 根据 locale 的字体策略与文字方向设置 html 属性。
 * 4. 把认证上下文与国际化上下文放在同一个稳定入口。
 */
export default async function LocaleLayout({ children, params }: Readonly<LocaleLayoutProps>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const localeDefinition = getLocaleDefinition(locale);

  if (!localeDefinition) {
    notFound();
  }

  /**
   * SSR 首屏主题策略：
   * 1. 优先读取用户已持久化 cookie，保证刷新后主题稳定。
   * 2. 若 cookie 缺失，先走深色基线，随后由首屏脚本按系统主题/本地存储校正。
   */
  const cookieStore = await cookies();
  const cookieTheme = normalizeThemeMode(cookieStore.get(THEME_COOKIE_NAME)?.value);
  const initialTheme: ThemeMode = cookieTheme ?? "dark";
  const themeBootstrapScript = getThemeBootstrapScript(initialTheme);

  return (
    <html
      lang={localeDefinition.htmlLang}
      dir={localeDefinition.rtl ? "rtl" : "ltr"}
      data-font-profile={localeDefinition.fontProfile}
      data-theme={initialTheme}
      suppressHydrationWarning
    >
      <body className={`${sharedFontVariables} ${getFontProfileClassName(localeDefinition.fontProfile)} font-sans antialiased`}>
        <script id="theme-bootstrap" dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
        <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC" now={new Date()}>
          <AuthProvider locale={locale}>{children}</AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
