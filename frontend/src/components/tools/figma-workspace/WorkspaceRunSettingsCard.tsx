import { Download, Info, LoaderCircle } from "lucide-react";

import type { ToolWorkspaceCopy } from "@/lib/tool-workspace";
import type { ToolAssetInput } from "@/types/contracts";

import { ActionButton, PanelCard, SelectField, SegmentedControl, SettingsRow } from "./workspace-execution-panel-shared";

interface WorkspaceRunSettingsCardProps {
  compact: boolean;
  settingsGridCompact: boolean;
  useSimplifiedRunControls: boolean;
  showCanvasActions: boolean;
  className?: string;
  workspace: ToolWorkspaceCopy;
  optionValue: string;
  quality: "draft" | "standard" | "high";
  sizeValue: string;
  formatValue: string;
  compressionValue: number;
  statusLabel: string;
  latencyMs: number | null;
  executionError: string | null;
  isStreaming: boolean;
  primaryOutput: ToolAssetInput | null;
  displayTitle?: string;
  toolLabel: string;
  toolSlug: string;
  onQualityChange: (value: "draft" | "standard" | "high") => void;
  onSizeChange: (value: string) => void;
  onFormatChange: (value: string) => void;
  onCompressionChange: (value: number) => void;
  onOptionValueChange: (value: string) => void;
  onRun: () => void;
}

export function WorkspaceRunSettingsCard({
  compact,
  settingsGridCompact,
  useSimplifiedRunControls,
  showCanvasActions,
  className,
  workspace,
  optionValue,
  quality,
  sizeValue,
  formatValue,
  compressionValue,
  statusLabel,
  latencyMs,
  executionError,
  isStreaming,
  primaryOutput,
  displayTitle,
  toolLabel,
  toolSlug,
  onQualityChange,
  onSizeChange,
  onFormatChange,
  onCompressionChange,
  onOptionValueChange,
  onRun,
}: WorkspaceRunSettingsCardProps) {
  return (
    <PanelCard
      compact={compact}
      title="Run Settings"
      accessory={<Info className="h-4 w-4 text-[color:var(--v0-text-3)]" />}
      bodyClassName={compact ? "grid grid-cols-3 items-start gap-x-2.5 gap-y-2" : settingsGridCompact ? "grid grid-cols-3 items-start gap-x-2.5 gap-y-2" : "space-y-4"}
      className={className}
    >
      <SettingsRow compact={compact} className={compact ? "col-span-1 min-w-0" : undefined} label="Quality">
        {useSimplifiedRunControls ? (
          <SelectField compact value={quality} options={["draft", "standard", "high"]} onChange={(value) => onQualityChange(value as "draft" | "standard" | "high")} />
        ) : (
          <SegmentedControl
            compact={compact}
            value={quality}
            options={[
              { value: "draft", label: "Draft" },
              { value: "standard", label: "Standard" },
              { value: "high", label: "High" },
            ]}
            onChange={(value) => onQualityChange(value as "draft" | "standard" | "high")}
          />
        )}
      </SettingsRow>

      <SettingsRow compact={compact} className={compact ? "col-span-2 min-w-0" : undefined} label="Size">
        <SelectField
          compact={compact}
          value={sizeValue}
          options={["1024 × 1024 (Square)", "1024 × 1536 (Portrait)", "1536 × 1024 (Landscape)"]}
          onChange={onSizeChange}
        />
      </SettingsRow>

      <SettingsRow compact={compact} className={compact ? "col-span-1 min-w-0" : undefined} label="Format">
        <SelectField compact={compact} value={formatValue} options={["PNG", "JPEG", "WebP"]} onChange={onFormatChange} />
      </SettingsRow>

      <SettingsRow compact={compact} className={compact ? "col-span-1 min-w-0" : undefined} label="Compression">
        <div className="flex items-center gap-3">
          <input
            type="range"
            min="40"
            max="100"
            value={compressionValue}
            onChange={(event) => onCompressionChange(Number(event.target.value))}
            className="h-2 flex-1 accent-[#2f3742]"
          />
          <span className="w-10 text-right text-sm text-[color:var(--v0-text-2)]">{compressionValue}%</span>
        </div>
      </SettingsRow>

      {workspace.option ? (
        <SettingsRow compact={compact} className={compact ? "col-span-1 min-w-0" : undefined} label={workspace.option.label}>
          {useSimplifiedRunControls ? (
            <SelectField
              compact
              value={workspace.option.choices.find((choice) => choice.value === optionValue)?.label ?? workspace.option.choices[0]?.label ?? ""}
              options={workspace.option.choices.map((choice) => choice.label)}
              onChange={(value) => {
                const matchedChoice = workspace.option?.choices.find((choice) => choice.label === value);
                if (matchedChoice) {
                  onOptionValueChange(matchedChoice.value);
                }
              }}
            />
          ) : (
            <SegmentedControl
              compact={compact}
              value={optionValue}
              options={workspace.option.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
              onChange={onOptionValueChange}
            />
          )}
        </SettingsRow>
      ) : null}

      <SettingsRow compact={compact} className={compact ? "col-span-2" : undefined} label="Status">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm text-[color:var(--v0-text-2)]">
            <span className={`h-2.5 w-2.5 rounded-full ${executionError ? "bg-rose-500" : isStreaming ? "bg-amber-500" : "bg-[#6d8968]"}`} />
            {statusLabel}
          </span>
          {latencyMs !== null ? <span className="text-sm text-[color:var(--v0-text-3)]">{latencyMs} ms</span> : null}
        </div>
      </SettingsRow>

      <button
        type="button"
        onClick={onRun}
        disabled={isStreaming}
        className={[
          "inline-flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-[#2f3742] text-base font-medium text-[#ffffff] shadow-[0_20px_40px_-24px_rgba(15,23,42,0.42)] transition-colors hover:bg-[#27303a] disabled:cursor-not-allowed disabled:opacity-70",
          compact ? `${showCanvasActions ? "col-span-3" : "col-span-2"} mt-1 h-9 text-[14px]` : "mt-4",
        ].join(" ")}
        style={{ color: "#ffffff" }}
      >
        {isStreaming ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
        {isStreaming ? "Running..." : toolSlug === "repair" ? "Apply Repair" : toolSlug === "edit" ? "Apply Edit" : toolSlug === "generate" ? "Generate Image" : "Run"}
      </button>

      {!showCanvasActions ? (
        <ActionButton
          compact
          className="col-span-1 mt-1"
          label="Download"
          icon={<Download className="h-4 w-4" />}
          href={primaryOutput?.url}
          download={primaryOutput?.filename ?? `${displayTitle ?? toolLabel}-result.png`}
          disabled={!primaryOutput}
        />
      ) : null}
    </PanelCard>
  );
}
