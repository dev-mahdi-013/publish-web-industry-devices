import { cn } from "@/lib/cn";

/** Colour family of a status pill, shared by every dashboard table. */
export type StatusTone =
  | "neutral"
  | "amber"
  | "accent"
  | "warning"
  | "info"
  | "success"
  | "danger";

const toneClassNames: Record<StatusTone, string> = {
  neutral: "border-(--dash-status-border) bg-(--dash-status-fill) text-(--dash-muted)",
  amber:
    "border-(--dash-status-amber-border) bg-(--dash-status-amber-fill) text-(--dash-highlight-text)",
  accent: "border-(--dash-accent) bg-(--dash-accent-soft) text-(--dash-highlight-text)",
  warning: "border-(--dash-highlight-line) bg-(--dash-highlight-tint) text-(--dash-highlight-text)",
  info: "border-(--dash-info) bg-(--dash-info-tint) text-(--dash-info)",
  success: "border-(--dash-success) bg-(--dash-success-tint) text-(--dash-success)",
  danger: "border-(--dash-danger-border) bg-(--dash-danger-chip) text-(--dash-danger)",
};

type StatusChipProps = {
  tone: StatusTone;
  children: string;
  className?: string;
};

/** The pill that carries the «وضعیت» (or priority) of a table row. */
export function StatusChip({ tone, children, className }: StatusChipProps) {
  return (
    <span
      className={cn(
        "inline-flex  items-center justify-center rounded-full border px-2.5 py-1 text-micro leading-4 font-bold whitespace-nowrap",
        toneClassNames[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
