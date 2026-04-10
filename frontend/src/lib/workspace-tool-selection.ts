/**
 * 统一工作台工具选择结果。
 *
 * `normalizedRequestedSlug` 会把 query 参数标准化成小写，便于页面决定是否要回写 URL。
 */
interface ResolveWorkspaceToolSelectionResult {
  resolvedSlug: string;
  normalizedRequestedSlug: string | null;
}

interface ResolveWorkspaceToolSelectionParams {
  requestedSlug?: string | null;
  initialToolSlug?: string | null;
  availableSlugs: string[];
}

/**
 * 根据 query 参数 + 服务端初始参数 + 可用工具列表，解析统一工作台的初始选中工具。
 *
 * 约束：
 * - query 参数优先；
 * - query 非法时自动回退到默认工具；
 * - 默认工具优先使用 `initialToolSlug`，否则使用可用列表第一个。
 */
export function resolveWorkspaceToolSelection({
  requestedSlug,
  initialToolSlug,
  availableSlugs,
}: ResolveWorkspaceToolSelectionParams): ResolveWorkspaceToolSelectionResult {
  const availableSlugSet = new Set(availableSlugs);
  const fallbackSlug = availableSlugs[0] ?? "";

  const normalizedRequestedSlug = normalizeWorkspaceToolSlug(requestedSlug);
  const normalizedInitialSlug = normalizeWorkspaceToolSlug(initialToolSlug);
  const desiredSlug = normalizedRequestedSlug ?? normalizedInitialSlug ?? fallbackSlug;
  const resolvedSlug = desiredSlug && availableSlugSet.has(desiredSlug) ? desiredSlug : fallbackSlug;

  return {
    resolvedSlug,
    normalizedRequestedSlug,
  };
}

function normalizeWorkspaceToolSlug(rawSlug: string | null | undefined): string | null {
  if (!rawSlug) {
    return null;
  }

  const normalized = rawSlug.trim().toLowerCase();
  return normalized || null;
}

