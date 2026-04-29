import { Info } from "lucide-react";

import type { ToolWorkspaceCopy } from "@/lib/tool-workspace";

import { PanelCard } from "./workspace-execution-panel-shared";

interface WorkspacePromptCardProps {
  compact: boolean;
  condensed: boolean;
  showAdvancedPromptFields: boolean;
  className?: string;
  workspace: ToolWorkspaceCopy;
  promptValue: string;
  promptHeight: number;
  negativePromptValue: string;
  negativePromptHeight: number;
  onPromptChange: (value: string) => void;
  onNegativePromptChange: (value: string) => void;
}

export function WorkspacePromptCard({
  compact,
  condensed,
  showAdvancedPromptFields,
  className,
  workspace,
  promptValue,
  promptHeight,
  negativePromptValue,
  negativePromptHeight,
  onPromptChange,
  onNegativePromptChange,
}: WorkspacePromptCardProps) {
  return (
    <PanelCard
      compact={compact}
      title="Prompt"
      accessory={<Info className="h-4 w-4 text-[color:var(--v0-text-3)]" />}
      bodyClassName={compact ? "space-y-2.5" : "space-y-4"}
      className={className}
    >
      <label className={compact ? "text-[13px] text-[color:var(--v0-text-2)]" : "text-sm text-[color:var(--v0-text-2)]"}>
        What do you want to create or change?
      </label>
      <textarea
        value={promptValue}
        onChange={(event) => onPromptChange(event.target.value)}
        placeholder={workspace.promptPlaceholder ?? "Describe the desired result..."}
        className={[
          "mt-3 w-full resize-none rounded-[16px] border border-[rgba(15,23,42,0.08)] bg-white text-[color:var(--v0-text)] outline-none placeholder:text-[color:var(--v0-text-3)]",
          compact ? "px-3 py-2 text-[13px] leading-[1.05rem]" : condensed ? "h-[88px] px-4 py-3 text-[15px] leading-6" : "min-h-[126px] px-4 py-3 text-[15px] leading-7",
        ].join(" ")}
        style={compact ? { height: promptHeight } : undefined}
      />
      <div className="mt-2 text-right text-xs text-[color:var(--v0-text-3)]">{promptValue.length} / 2000</div>

      {showAdvancedPromptFields ? (
        <>
          <label className={["block text-[color:var(--v0-text-2)]", compact ? "mt-2 text-[13px]" : "mt-4 text-sm"].join(" ")}>
            Avoid / Negative <span className="text-[color:var(--v0-text-3)]">(optional)</span>
          </label>
          <textarea
            value={negativePromptValue}
            onChange={(event) => onNegativePromptChange(event.target.value)}
            placeholder="Describe what to avoid..."
            className={[
              "mt-3 w-full resize-none rounded-[16px] border border-[rgba(15,23,42,0.08)] bg-white text-[color:var(--v0-text)] outline-none placeholder:text-[color:var(--v0-text-3)]",
              compact ? "px-3 py-2 text-[13px] leading-[1.05rem]" : condensed ? "h-[56px] px-4 py-3 text-[15px] leading-6" : "min-h-[82px] px-4 py-3 text-[15px] leading-7",
            ].join(" ")}
            style={compact ? { height: negativePromptHeight } : undefined}
          />
          <div className="mt-2 text-right text-xs text-[color:var(--v0-text-3)]">{negativePromptValue.length} / 1000</div>
        </>
      ) : (
        <p className="text-[12px] leading-5 text-[color:var(--v0-text-3)]">Negative prompt and extra controls stay available on wider screens.</p>
      )}
    </PanelCard>
  );
}
