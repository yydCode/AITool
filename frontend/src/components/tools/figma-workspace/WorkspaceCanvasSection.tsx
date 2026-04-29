import Image from "next/image";
import { ArrowLeftRight, Download, ImagePlus, Plus, Upload } from "lucide-react";

import type { ToolAssetInput } from "@/types/contracts";

import { ActionButton, passthroughLoader } from "./workspace-execution-panel-shared";

interface PreviewThumbAsset {
  url: string;
  filename?: string;
  objectPosition?: string;
}

interface WorkspaceCanvasSectionProps {
  displayTitle?: string;
  toolName: string;
  modeHint: string;
  canvasView: "before" | "after";
  showDemoState: boolean;
  useCompactUi: boolean;
  isCondensed: boolean;
  canvasHeight: number;
  referenceCardSize: number;
  addReferenceCardWidth: number;
  addMoreCardSize: number;
  canvasAsset: ToolAssetInput | null;
  primaryOutput: ToolAssetInput | null;
  displayedReferences: PreviewThumbAsset[];
  canCompare: boolean;
  demoCanvasImage: string;
  onCanvasViewChange: (view: "before" | "after") => void;
  onComparisonToggle: () => void;
  onPrimaryUploadClick: () => void;
  onReferenceUploadClick: () => void;
  onUseOutputAsInput: () => void;
}

export function WorkspaceCanvasSection({
  displayTitle,
  toolName,
  modeHint,
  canvasView,
  showDemoState,
  useCompactUi,
  isCondensed,
  canvasHeight,
  referenceCardSize,
  addReferenceCardWidth,
  addMoreCardSize,
  canvasAsset,
  primaryOutput,
  displayedReferences,
  canCompare,
  demoCanvasImage,
  onCanvasViewChange,
  onComparisonToggle,
  onPrimaryUploadClick,
  onReferenceUploadClick,
  onUseOutputAsInput,
}: WorkspaceCanvasSectionProps) {
  const showCanvasActions = !useCompactUi;

  return (
    <section
      className={[
        "flex min-h-0 flex-1 flex-col px-[clamp(16px,1.4vw,20px)] max-[1360px]:px-4",
        useCompactUi ? "py-2.5" : isCondensed ? "py-3" : "py-4",
      ].join(" ")}
    >
      <div
        className={[
          "rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.72)] shadow-[0_28px_60px_-44px_rgba(15,23,42,0.2)] max-[1360px]:rounded-[24px] max-[1360px]:px-3.5",
          useCompactUi ? "px-3 py-3" : isCondensed ? "px-3.5 py-3" : "px-4 py-4",
        ].join(" ")}
      >
        <div className={["flex items-center justify-between gap-3", useCompactUi ? "mb-2.5" : "mb-4 max-[1360px]:mb-3"].join(" ")}>
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[color:var(--v0-text-2)]">Canvas</p>
            <p className="mt-1 truncate whitespace-nowrap text-[14px] text-[color:var(--v0-text-2)]">
              {displayTitle ?? toolName} · {modeHint}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-[clamp(8px,0.8vw,12px)]">
            <div className="inline-flex h-10 rounded-[14px] border border-[rgba(15,23,42,0.08)] bg-white p-1">
              <button
                type="button"
                onClick={() => onCanvasViewChange("before")}
                className={[
                  "flex h-8 min-w-[72px] items-center justify-center rounded-[11px] px-5 text-sm transition-colors",
                  canvasView === "before" ? "bg-[rgba(15,23,42,0.08)] text-[color:var(--v0-text)]" : "text-[color:var(--v0-text-2)]",
                ].join(" ")}
              >
                Before
              </button>
              <button
                type="button"
                onClick={() => onCanvasViewChange("after")}
                style={canvasView === "after" ? { color: "#ffffff" } : undefined}
                className={[
                  "flex h-8 min-w-[72px] items-center justify-center rounded-[11px] px-5 text-sm transition-colors",
                  canvasView === "after" ? "bg-[#2f3742] text-[#ffffff]" : "text-[color:var(--v0-text-2)]",
                ].join(" ")}
              >
                After
              </button>
            </div>

            <button
              type="button"
              onClick={onComparisonToggle}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-[rgba(15,23,42,0.08)] bg-white text-[color:var(--v0-text-2)]"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[24px] bg-[#efe9df] max-[1360px]:rounded-[20px]">
          <div
            className="relative aspect-[876/575] w-full"
            style={{
              height: canvasHeight,
              maxHeight: canvasHeight,
            }}
          >
            {canvasAsset ? (
              <Image
                loader={passthroughLoader}
                unoptimized
                src={canvasAsset.url}
                alt="Canvas preview"
                fill
                sizes="(max-width: 1536px) 60vw, 900px"
                className="object-cover"
              />
            ) : showDemoState ? (
              <Image
                loader={passthroughLoader}
                unoptimized
                src={demoCanvasImage}
                alt="Workspace demo preview"
                fill
                sizes="(max-width: 1536px) 60vw, 900px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(180deg,#f2ede5_0%,#ece5db_100%)]">
                <button
                  type="button"
                  onClick={onPrimaryUploadClick}
                  className="group flex w-full max-w-[420px] flex-col items-center justify-center rounded-[28px] border border-dashed border-[rgba(15,23,42,0.14)] bg-[rgba(255,255,255,0.58)] px-8 py-16 transition-colors hover:bg-white"
                >
                  <div className="grid h-16 w-16 place-items-center rounded-full bg-[rgba(15,23,42,0.05)] text-[color:var(--v0-text-2)]">
                    <Upload className="h-7 w-7" />
                  </div>
                  <p className="mt-6 text-2xl font-semibold tracking-[-0.03em] text-[color:var(--v0-text)]">Upload image to start</p>
                  <p className="mt-2 text-sm text-[color:var(--v0-text-3)]">JPG, PNG, WEBP up to 10MB</p>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className={useCompactUi ? "mt-2.5" : "mt-4 max-[1360px]:mt-3"}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[color:var(--v0-text-2)]">
            References <span className="normal-case font-normal text-[color:var(--v0-text-3)]">(optional)</span>
          </p>
          <div className={["mt-3 flex overflow-hidden pb-1", useCompactUi ? "gap-2.5" : "gap-[clamp(12px,1vw,16px)] max-[1360px]:gap-3"].join(" ")}>
            <button
              type="button"
              onClick={onReferenceUploadClick}
              className={[
                "flex shrink-0 flex-col items-center justify-center border border-dashed border-[rgba(15,23,42,0.16)] bg-[rgba(255,255,255,0.55)] text-[color:var(--v0-text-3)]",
                useCompactUi ? "rounded-[14px]" : isCondensed ? "rounded-[18px]" : "rounded-[20px]",
              ].join(" ")}
              style={{
                height: referenceCardSize,
                width: addReferenceCardWidth,
              }}
            >
              <Plus className="h-5 w-5" />
              <span className="mt-3 text-sm">Add reference</span>
            </button>

            {displayedReferences.map((asset, index) => (
              <div
                key={`${asset.url}-${index}`}
                className={[
                  "shrink-0 overflow-hidden border border-[rgba(15,23,42,0.08)] bg-white",
                  useCompactUi ? "rounded-[14px]" : isCondensed ? "rounded-[18px]" : "rounded-[20px]",
                ].join(" ")}
                style={{
                  height: referenceCardSize,
                  width: addReferenceCardWidth,
                }}
              >
                <Image
                  loader={passthroughLoader}
                  unoptimized
                  src={asset.url}
                  alt={asset.filename ?? `Reference ${index + 1}`}
                  width={120}
                  height={92}
                  className="h-full w-full object-cover"
                  style={asset.objectPosition ? { objectPosition: asset.objectPosition } : undefined}
                />
              </div>
            ))}

            <button
              type="button"
              onClick={onReferenceUploadClick}
              className={[
                "flex shrink-0 items-center justify-center border border-dashed border-[rgba(15,23,42,0.12)] bg-[rgba(255,255,255,0.45)] text-[color:var(--v0-text-3)]",
                useCompactUi ? "rounded-[14px]" : isCondensed ? "rounded-[18px]" : "rounded-[20px]",
              ].join(" ")}
              style={{
                height: addMoreCardSize,
                width: addMoreCardSize,
              }}
            >
              Add more
            </button>
          </div>
        </div>

        {showCanvasActions ? (
          <div className={["flex flex-wrap items-center", useCompactUi ? "mt-2.5 gap-2" : "mt-5 gap-[clamp(12px,1vw,16px)] max-[1360px]:mt-4 max-[1360px]:gap-3"].join(" ")}>
            <ActionButton
              compact={useCompactUi}
              label="Download"
              icon={<Download className="h-4 w-4" />}
              href={primaryOutput?.url}
              download={primaryOutput?.filename ?? `${displayTitle ?? toolName}-result.png`}
              disabled={!primaryOutput}
            />
            <ActionButton
              compact={useCompactUi}
              label="Use as next input"
              icon={<ImagePlus className="h-4 w-4" />}
              onClick={onUseOutputAsInput}
              disabled={!primaryOutput}
            />
            <ActionButton
              compact={useCompactUi}
              label="Compare"
              icon={<ArrowLeftRight className="h-4 w-4" />}
              onClick={onComparisonToggle}
              disabled={!canCompare}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
