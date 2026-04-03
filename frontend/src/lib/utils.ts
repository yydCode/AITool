import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * 统一类名合并工具。
 *
 * 设计意图：
 * 1. 先用 `clsx` 处理条件类名与数组输入，避免 JSX 中出现大量三元字符串拼接。
 * 2. 再用 `tailwind-merge` 处理 Tailwind 冲突类（如重复的 `px-*`、`text-*`），保证最终样式可预测。
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

