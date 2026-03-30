import type { Locale } from "@/types/marketing";

export interface LocaleMessageTemplates {
  usageSummary: string;
  requestFailed: string;
  syncedFromBackend: string;
}

export const localeMessageTemplates: Record<Locale, LocaleMessageTemplates> = {
  en: {
    usageSummary: "{inputTokens} input · {outputTokens} output",
    requestFailed: "Request failed with status {status}.",
    syncedFromBackend: "{count} tools synced from the backend",
  },
  "zh-CN": {
    usageSummary: "输入 {inputTokens} · 输出 {outputTokens}",
    requestFailed: "请求失败，状态码 {status}。",
    syncedFromBackend: "已从后端同步 {count} 个工具",
  },
  fr: {
    usageSummary: "{inputTokens} entrée · {outputTokens} sortie",
    requestFailed: "Échec de la requête, code {status}.",
    syncedFromBackend: "{count} outils synchronisés depuis le backend",
  },
  es: {
    usageSummary: "{inputTokens} entrada · {outputTokens} salida",
    requestFailed: "La solicitud falló con el estado {status}.",
    syncedFromBackend: "{count} herramientas sincronizadas desde el backend",
  },
};

export function formatLocaleTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? ""));
}
