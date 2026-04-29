import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { FALLBACK_CAPABILITIES, getFallbackCapabilities } from "@/services/capabilities";
import type { CapabilityDetail } from "@/types/contracts";
import type { Locale } from "@/types/marketing";

import { FigmaWorkspacePageView } from "./figma-workspace-page-view";

interface WorkspacePageViewProps {
  locale: Locale;
  initialCapabilitySlug?: string | null;
  legacyToolSlug?: string | null;
}

/**
 * 独立工作台页面容器（Server Component）。
 *
 * 当前保留 Figma 工作台视觉壳层，但首屏仍预取公开工具契约。
 * 这样 Figma 页面只负责视觉与交互布局，真实执行仍复用统一工具链路。
 */
export async function WorkspacePageView({
  locale,
  initialCapabilitySlug = null,
  legacyToolSlug = null,
}: WorkspacePageViewProps) {
  /**
   * 工作台首屏必须稳定返回，不能把生产页渲染绑定到实时后端请求。
   *
   * 公开能力组在这一版已经固定为 3 个，因此 SSR 直接读取本地能力契约；
   * 真正需要后端最新细节时，再由客户端按需刷新对应 capability detail。
   */
  const capabilities = getFallbackCapabilities();
  const initialCapabilityDetailBySlug = FALLBACK_CAPABILITIES.reduce<Record<string, CapabilityDetail>>((accumulator, capability) => {
    accumulator[capability.slug] = capability;
    return accumulator;
  }, {});

  return (
    <WorkspaceShell>
      <FigmaWorkspacePageView
        locale={locale}
        capabilities={capabilities}
        initialCapabilitySlug={initialCapabilitySlug}
        legacyToolSlug={legacyToolSlug}
        initialCapabilityDetailBySlug={initialCapabilityDetailBySlug}
      />
    </WorkspaceShell>
  );
}
