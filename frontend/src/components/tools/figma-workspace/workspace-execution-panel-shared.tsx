import Image, { type ImageLoaderProps } from "next/image";
import type { ReactNode } from "react";

function passthroughLoader({ src }: ImageLoaderProps) {
  return src;
}

function PanelCard({
  title,
  accessory,
  bodyClassName,
  className,
  compact = false,
  children,
}: {
  title: string;
  accessory?: ReactNode;
  bodyClassName?: string;
  className?: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={[
        "rounded-[24px] border border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.78)] shadow-[0_20px_40px_-34px_rgba(15,23,42,0.18)] max-[1360px]:rounded-[20px]",
        compact ? "p-3" : "p-4 max-[1360px]:p-3.5",
        className,
      ].join(" ")}
    >
      <div className={[compact ? "mb-2.5" : "mb-4", "flex items-center justify-between"].join(" ")}>
        <h3 className="text-[15px] font-semibold uppercase tracking-[0.04em] text-[color:var(--v0-text)]">{title}</h3>
        {accessory}
      </div>
      <div className={bodyClassName ?? "space-y-4"}>{children}</div>
    </section>
  );
}

function InputRow({
  compact = false,
  label,
  summary,
  buttonLabel,
  onClick,
  thumbnailUrl,
  thumbnailObjectPosition,
  extraThumbnails = [],
}: {
  compact?: boolean;
  label: string;
  summary: string;
  buttonLabel: string;
  onClick: () => void;
  thumbnailUrl?: string | null;
  thumbnailObjectPosition?: string;
  extraThumbnails?: Array<{ url: string; objectPosition?: string }>;
}) {
  return (
    <div
      className={[
        "rounded-[18px] border border-[rgba(15,23,42,0.06)] bg-[rgba(255,255,255,0.62)] max-[1360px]:rounded-[16px]",
        compact ? "p-1.5" : "p-3 max-[1360px]:p-2.5",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <div className={["flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[rgba(15,23,42,0.05)]", compact ? "h-8 w-8" : "h-10 w-10"].join(" ")}>
          {thumbnailUrl ? (
            <Image
              loader={passthroughLoader}
              unoptimized
              src={thumbnailUrl}
              alt={label}
              width={compact ? 32 : 40}
              height={compact ? 32 : 40}
              className="h-full w-full object-cover"
              style={thumbnailObjectPosition ? { objectPosition: thumbnailObjectPosition } : undefined}
            />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4 text-[color:var(--v0-text-3)]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 16V4" />
              <path d="M7 9l5-5 5 5" />
              <path d="M20 16.74A4 4 0 0 1 17 18H7a4 4 0 0 1-3-1.26" />
            </svg>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={compact ? "text-[13px] font-medium text-[color:var(--v0-text)]" : "text-sm font-medium text-[color:var(--v0-text)]"}>{label}</p>
              <p className="mt-1 text-xs text-[color:var(--v0-text-3)]">{summary}</p>
            </div>
            <button
              type="button"
              onClick={onClick}
              className={[
                "rounded-xl border border-[rgba(15,23,42,0.08)] bg-white text-[color:var(--v0-text-2)] transition-colors hover:bg-[rgba(15,23,42,0.04)]",
                compact ? "px-2 py-1 text-[12px]" : "px-3 py-2 text-sm",
              ].join(" ")}
            >
              {buttonLabel}
            </button>
          </div>
          {extraThumbnails.length > 0 ? (
            <div className="mt-3 flex items-center gap-2">
              {extraThumbnails.map((asset) => (
                <div
                  key={`${asset.url}-${asset.objectPosition ?? "center"}`}
                  className={["overflow-hidden rounded-lg bg-[rgba(15,23,42,0.05)]", compact ? "h-7 w-7" : "h-8 w-8"].join(" ")}
                >
                  <Image
                    loader={passthroughLoader}
                    unoptimized
                    src={asset.url}
                    alt=""
                    width={compact ? 28 : 32}
                    height={compact ? 28 : 32}
                    className="h-full w-full object-cover"
                    style={asset.objectPosition ? { objectPosition: asset.objectPosition } : undefined}
                  />
                </div>
              ))}
              <span className="rounded-lg bg-[rgba(15,23,42,0.06)] px-2 py-1 text-xs text-[color:var(--v0-text-3)]">+{Math.max(0, extraThumbnails.length)}</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SettingsRow({
  label,
  className,
  compact = false,
  children,
}: {
  label: string;
  className?: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <p className={[compact ? "mb-1 text-[11px]" : "mb-2 text-sm", "text-[color:var(--v0-text-2)]"].join(" ")}>{label}</p>
      {children}
    </div>
  );
}

function SegmentedControl({
  compact = false,
  value,
  options,
  onChange,
}: {
  compact?: boolean;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className={["grid grid-cols-3", compact ? "gap-1" : "gap-2 max-[1360px]:gap-1.5"].join(" ")}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={[
            compact ? "rounded-[10px] px-1.5 py-1 text-[11px] transition-colors" : "rounded-[12px] px-3 py-2 text-sm transition-colors",
            value === option.value ? "bg-[#f0f1f2] text-[color:var(--v0-text)] shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08)]" : "bg-white text-[color:var(--v0-text-2)]",
          ].join(" ")}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function SelectField({
  compact = false,
  value,
  options,
  onChange,
}: {
  compact?: boolean;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={[
        "w-full rounded-[14px] border border-[rgba(15,23,42,0.08)] bg-white px-3 text-[color:var(--v0-text)] outline-none",
        compact ? "h-8 text-[12px]" : "h-11 text-sm",
      ].join(" ")}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

function ActionButton({
  compact = false,
  className: customClassName,
  label,
  icon,
  onClick,
  href,
  download,
  disabled = false,
}: {
  compact?: boolean;
  className?: string;
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  href?: string;
  download?: string;
  disabled?: boolean;
}) {
  const buttonClassName = [
    "inline-flex items-center justify-center border border-[rgba(15,23,42,0.08)] bg-white font-medium text-[color:var(--v0-text-2)] shadow-[0_12px_30px_-28px_rgba(15,23,42,0.18)] transition-colors hover:bg-[rgba(15,23,42,0.03)] disabled:cursor-not-allowed disabled:opacity-45",
    compact
      ? "h-8 min-w-[104px] gap-1.5 rounded-[14px] px-3 text-[12px]"
      : "h-12 min-w-[180px] gap-3 rounded-[18px] px-5 text-sm max-[1360px]:min-w-[136px] max-[1360px]:gap-2 max-[1360px]:px-3.5 max-[1360px]:h-10",
    customClassName,
  ].join(" ");

  if (href && !disabled) {
    return (
      <a href={href} download={download} className={buttonClassName}>
        {icon}
        {label}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} disabled={disabled} className={buttonClassName}>
      {icon}
      {label}
    </button>
  );
}

export { ActionButton, InputRow, PanelCard, SelectField, SegmentedControl, SettingsRow, passthroughLoader };
