import type { Metadata } from "next";
import { Inter, Manrope, Noto_Sans_SC, Space_Grotesk } from "next/font/google";
import { headers } from "next/headers";

import { env } from "@/config/env";
import { AuthProvider } from "@/hooks/use-auth";
import { getLocaleFromPathname } from "@/lib/i18n";

import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const notoSansSc = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: "AITOOL Studio",
  description: "AITOOL Studio",
  icons: {
    icon: "/favicon.ico",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  const localeHeader = requestHeaders.get("x-locale-pathname") ?? "/";
  const locale = getLocaleFromPathname(localeHeader);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${manrope.variable} ${notoSansSc.variable} ${spaceGrotesk.variable} ${inter.variable} font-sans antialiased`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
