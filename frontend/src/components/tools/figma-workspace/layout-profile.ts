import type { WorkspaceDensity } from "./Sidebar";

interface WorkspaceLayoutProfile {
  canvasHeight: number;
  referenceCardSize: number;
  addReferenceCardWidth: number;
  addMoreCardSize: number;
  promptHeight: number;
  negativePromptHeight: number;
  bottomActionsCompact: boolean;
  settingsGridCompact: boolean;
}

const WORKSPACE_LAYOUT_PROFILE: Record<WorkspaceDensity, WorkspaceLayoutProfile> = {
  regular: {
    canvasHeight: 575,
    referenceCardSize: 92,
    addReferenceCardWidth: 120,
    addMoreCardSize: 92,
    promptHeight: 126,
    negativePromptHeight: 82,
    bottomActionsCompact: false,
    settingsGridCompact: false,
  },
  condensed: {
    canvasHeight: 438,
    referenceCardSize: 78,
    addReferenceCardWidth: 100,
    addMoreCardSize: 78,
    promptHeight: 80,
    negativePromptHeight: 48,
    bottomActionsCompact: false,
    settingsGridCompact: false,
  },
  compact: {
    canvasHeight: 190,
    referenceCardSize: 64,
    addReferenceCardWidth: 82,
    addMoreCardSize: 64,
    promptHeight: 58,
    negativePromptHeight: 38,
    bottomActionsCompact: true,
    settingsGridCompact: true,
  },
};

/**
 * 新工作台的桌面三档密度配置集中在这里，避免尺寸规则散落在 JSX 中，
 * 后续做 1536/1440/1280 像素校准时只需要改一处。
 */
export function getWorkspaceLayoutProfile(density: WorkspaceDensity): WorkspaceLayoutProfile {
  return WORKSPACE_LAYOUT_PROFILE[density];
}

export type { WorkspaceLayoutProfile };
