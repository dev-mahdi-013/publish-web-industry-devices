import { cn } from "@/lib/cn";

type ContractChipProps = {
  tone: "success" | "danger" | "info";
  size?: "sm" | "md";
  className?: string;
  children: string;
};

/** The small status pill used for the access limit and documents columns. */
export function ContractChip({ tone, size = "sm", className, children }: ContractChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-full",
        size === "md"
          ? "min-w-[76px] px-4 py-1.5 text-note leading-5"
          : "px-2.5 py-1 text-micro leading-4",
        size === "md"
          ? tone === "success"
            ? "bg-(--dash-owner) text-white"
            : tone === "info"
              ? "bg-(--dash-tenant) text-white"
              : "bg-(--dash-danger) text-white"
          : tone === "success"
            ? "border border-(--dash-success) bg-(--dash-success-tint) text-(--dash-success)"
            : tone === "info"
              ? "border border-(--dash-info) bg-(--dash-info-tint) text-(--dash-info)"
              : "border border-(--dash-danger) bg-(--dash-danger-chip) text-(--dash-danger)",
        className,
      )}
    >
      {children}
    </span>
  );
}
