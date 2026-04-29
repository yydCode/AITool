import { Info } from "lucide-react";

import { hasMagicEraserMask } from "@/lib/magic-eraser-mask";
import type { ToolAssetInput } from "@/types/contracts";
import type { MagicEraserMaskDefinition } from "@/types/magic-eraser-mask";
import type { Locale } from "@/types/marketing";

import { MagicEraserMaskEditor } from "../magic-eraser-mask-editor";

import { InputRow, PanelCard } from "./workspace-execution-panel-shared";

function formatAssetSummary(asset: ToolAssetInput | null): string {
  if (!asset) {
    return "(optional)";
  }

  const parts = [asset.filename ?? "image"];
  if (asset.width && asset.height) {
    parts.push(`${asset.width} × ${asset.height}`);
  }
  return parts.join(" · ");
}

interface WorkspaceInputsCardProps {
  compact: boolean;
  className?: string;
  locale: Locale;
  toolSlug: string;
  inputAsset: ToolAssetInput | null;
  referenceAssets: ToolAssetInput[];
  uploadedMaskAsset: ToolAssetInput | null;
  magicMask: MagicEraserMaskDefinition;
  showDemoState: boolean;
  showDemoExtraThumbnails: boolean;
  demoBagThumb: string;
  demoVaseThumb: string;
  demoStoneThumb: string;
  demoFabricThumb: string;
  demoZipperThumb: string;
  onPrimaryUploadClick: () => void;
  onReferenceUploadClick: () => void;
  onMaskUploadClick: () => void;
  onMaskEditorChange: (value: MagicEraserMaskDefinition | ((previous: MagicEraserMaskDefinition) => MagicEraserMaskDefinition)) => void;
}

export function WorkspaceInputsCard({
  compact,
  className,
  locale,
  toolSlug,
  inputAsset,
  referenceAssets,
  uploadedMaskAsset,
  magicMask,
  showDemoState,
  showDemoExtraThumbnails,
  demoBagThumb,
  demoVaseThumb,
  demoStoneThumb,
  demoFabricThumb,
  demoZipperThumb,
  onPrimaryUploadClick,
  onReferenceUploadClick,
  onMaskUploadClick,
  onMaskEditorChange,
}: WorkspaceInputsCardProps) {
  return (
    <PanelCard
      compact={compact}
      title="Inputs"
      accessory={<Info className="h-4 w-4 text-[color:var(--v0-text-3)]" />}
      bodyClassName={compact ? "space-y-2.5" : "space-y-4"}
      className={className}
    >
      <InputRow
        compact={compact}
        label="Primary image"
        summary={formatAssetSummary(inputAsset)}
        buttonLabel={inputAsset ? "Change" : "Upload"}
        onClick={onPrimaryUploadClick}
        thumbnailUrl={inputAsset?.url ?? (showDemoState ? demoBagThumb : undefined)}
      />
      <InputRow
        compact={compact}
        label="References"
        summary={referenceAssets.length > 0 ? `${referenceAssets.length} selected` : "(optional)"}
        buttonLabel="Change"
        onClick={onReferenceUploadClick}
        thumbnailUrl={referenceAssets[0]?.url ?? (showDemoState ? demoVaseThumb : undefined)}
        extraThumbnails={
          referenceAssets.length > 0
            ? referenceAssets.slice(1, 4).map((asset) => ({ url: asset.url }))
            : showDemoExtraThumbnails
              ? [{ url: demoStoneThumb }, { url: demoFabricThumb }, { url: demoZipperThumb }]
              : []
        }
      />
      <InputRow
        compact={compact}
        label="Mask"
        summary={toolSlug === "repair" ? (hasMagicEraserMask(magicMask) || uploadedMaskAsset ? "Attached" : "(optional)") : "(optional)"}
        buttonLabel={toolSlug === "repair" ? "Upload" : "Optional"}
        onClick={onMaskUploadClick}
        thumbnailUrl={uploadedMaskAsset?.url}
      />

      {toolSlug === "repair" && inputAsset ? (
        <div className="mt-4 rounded-[20px] border border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.75)] p-3">
          <MagicEraserMaskEditor locale={locale} asset={inputAsset} value={magicMask} onChange={onMaskEditorChange} />
        </div>
      ) : null}
    </PanelCard>
  );
}
