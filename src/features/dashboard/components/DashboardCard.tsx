import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type DashboardCardProps = {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** The white rounded panel every dashboard block sits in. */
export function DashboardCard({ title, action, className, children }: DashboardCardProps) {
  return (
    <section
      className={cn(
        "rounded-[26px] border border-(--dash-border) bg-white p-5 shadow-[0_2px_10px_rgba(16,24,40,0.04)]",
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title ? (
            <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
              <span className="size-1.5 rounded-full bg-(--dash-bullet)" />
              {title}
            </h2>
          ) : (
            <span />
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
