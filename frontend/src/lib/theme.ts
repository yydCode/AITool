/**
 * 主题系统公共工具。
 *
 * 设计目标：
 * 1. 用统一入口管理主题读写，避免组件各自直接操作 localStorage / cookie。
 * 2. 保证主题优先级稳定：localStorage > cookie > 系统主题 > 默认值。
 * 3. 保证主题切换后立即生效，并通过自定义事件通知页面其它区域刷新状态。
 */

export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "AITOOL_THEME";
export const THEME_COOKIE_NAME = "AITOOL_THEME";
export const THEME_CHANGE_EVENT = "AITOOL_THEME_CHANGE";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * 归一化主题值，避免非法字符串进入主题系统。
 */
export function normalizeThemeMode(value: string | null | undefined): ThemeMode | null {
  if (value === "light" || value === "dark") {
    return value;
  }
  return null;
}

/**
 * 根据系统偏好推断主题。
 *
 * 默认回退到 dark，符合当前项目“深色系为基线”的现状。
 */
export function resolveSystemThemeMode(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }

  if (window.matchMedia?.("(prefers-color-scheme: light)").matches) {
    return "light";
  }

  return "dark";
}

/**
 * 从 localStorage 读取主题偏好。
 */
export function readThemeModeFromStorage(): ThemeMode | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return normalizeThemeMode(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

/**
 * 从 cookie 字符串里提取主题偏好。
 *
 * 这里支持传入任意 cookie 原文，便于 SSR 场景和测试场景复用。
 */
export function readThemeModeFromCookieString(cookie: string | null | undefined): ThemeMode | null {
  if (!cookie) {
    return null;
  }

  const entries = cookie.split(";").map((item) => item.trim());
  const prefix = `${THEME_COOKIE_NAME}=`;
  const target = entries.find((item) => item.startsWith(prefix));

  if (!target) {
    return null;
  }

  const raw = decodeURIComponent(target.slice(prefix.length));
  return normalizeThemeMode(raw);
}

/**
 * 从 document.cookie 读取主题偏好。
 */
export function readThemeModeFromCookie(): ThemeMode | null {
  if (typeof document === "undefined") {
    return null;
  }
  return readThemeModeFromCookieString(document.cookie);
}

/**
 * 将主题应用到根节点。
 *
 * 约束：
 * - 统一写入 `html[data-theme]`，让 CSS 变量和主题覆盖规则都依赖同一信号源。
 * - 同步设置 color-scheme，提升原生控件和浏览器滚动条在不同主题下的一致性。
 */
export function applyThemeModeToDocument(mode: ThemeMode): void {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.setAttribute("data-theme", mode);
  document.documentElement.style.colorScheme = mode;
}

/**
 * 解析客户端当前应使用的主题。
 */
export function resolveClientThemeMode(): ThemeMode {
  return readThemeModeFromStorage() ?? readThemeModeFromCookie() ?? resolveSystemThemeMode();
}

/**
 * 持久化主题，并广播主题变更事件。
 */
export function persistThemeMode(mode: ThemeMode): void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // localStorage 不可用时不阻断主题切换，继续走 cookie 与 DOM 更新。
  }

  document.cookie = `${THEME_COOKIE_NAME}=${encodeURIComponent(mode)}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
  applyThemeModeToDocument(mode);
  window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { mode } }));
}

/**
 * 生成首屏主题初始化脚本，尽量避免 hydration 前后的主题闪烁。
 */
export function getThemeBootstrapScript(defaultTheme: ThemeMode): string {
  return `(() => {
  const THEME_STORAGE_KEY = "${THEME_STORAGE_KEY}";
  const THEME_COOKIE_NAME = "${THEME_COOKIE_NAME}";
  const DEFAULT_THEME = "${defaultTheme}";
  const normalize = (value) => (value === "light" || value === "dark" ? value : null);
  const readFromCookie = () => {
    const target = document.cookie
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(THEME_COOKIE_NAME + "="));
    if (!target) return null;
    return normalize(decodeURIComponent(target.slice(THEME_COOKIE_NAME.length + 1)));
  };

  let mode = DEFAULT_THEME;
  try {
    const storageValue = normalize(window.localStorage.getItem(THEME_STORAGE_KEY));
    if (storageValue) {
      mode = storageValue;
    } else {
      const cookieValue = readFromCookie();
      if (cookieValue) {
        mode = cookieValue;
      } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
        mode = "light";
      }
    }
  } catch {
    // 忽略读取异常，走默认主题即可。
  }

  document.documentElement.setAttribute("data-theme", mode);
  document.documentElement.style.colorScheme = mode;
})();`;
}
