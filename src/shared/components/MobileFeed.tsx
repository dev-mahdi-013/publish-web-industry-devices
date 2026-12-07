import { Spinner } from "@heroui/react";
import { cn } from "@/lib/cn";

type MobileFieldProps = {
  label: string;
  value: string | number;
  /** Bold values the design highlights. */
  isBold?: boolean;
  /** Numbers and codes shown left-to-right. */
  isLtr?: boolean;
};

/** One label/value line of the mobile cards that replace the tables under `lg`. */
export function MobileField({ label, value, isBold = false, isLtr = false }: MobileFieldProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-caption text-(--dash-muted)">{label}</span>
      <span
        className={cn("min-w-0 truncate text-label text-foreground", isBold && "font-medium")}
        dir={isLtr ? "ltr" : undefined}
      >
        {value}
      </span>
    </div>
  );
}

/** Sentinel + spinner shown at the end of an endless mobile feed while the next batch loads. */
export function FeedLoader({
  sentinelRef,
  isLoading,
}: {
  sentinelRef: React.Ref<HTMLDivElement>;
  isLoading: boolean;
}) {
  return (
    <div ref={sentinelRef} className="flex h-10 items-center justify-center">
      {isLoading && (
        <span className="flex items-center gap-2 text-caption text-(--dash-muted)">
          <Spinner size="sm" />
          در حال دریافت...
        </span>
      )}
    </div>
  );
}
