import { Manrope, Noto_Sans_SC, Space_Grotesk } from "next/font/google";

import type { FontProfile } from "./locales";

/**
 * 字体策略说明：
 * 1. 当前阶段只启用英文与简体中文，因此保留 Latin / CJK 两套核心字体。
 * 2. 未来新增小语种时，只需要在 locale 注册表里声明 `fontProfile`，
 *    再在这里补充对应 profile 的样式映射即可。
 * 3. 这里不再暴露散落的字体变量给页面层，统一由 layout 按 profile 选择。
 */
const latinSans = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const latinDisplay = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "700"],
});

const cjkSans = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const sharedFontVariables = [latinSans.variable, latinDisplay.variable, cjkSans.variable].join(" ");

export function getFontProfileClassName(fontProfile: FontProfile): string {
  if (fontProfile === "cjk") {
    return "font-profile-cjk";
  }

  if (fontProfile === "southeast-asia") {
    return "font-profile-sea";
  }

  return "font-profile-latin";
}
