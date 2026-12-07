import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

type ActionIconButtonProps = Omit<ComponentPropsWithRef<"button">, "aria-label" | "type"> & {
  /** Screen-reader label of the icon-only button. */
  label: string;
  children: ReactNode;
};

/**
 * The 40×26 rounded action button of every table's «عملیات» column (view, print, delete…).
 * Change its size once here and every table follows.
 */
export function ActionIconButton({ label, className, children, ...props }: ActionIconButtonProps) {
  return (
    <button
      aria-label={label}
      className={cn(
        "flex h-[26px] w-[40px] cursor-pointer items-center justify-center rounded-2xl bg-(--dash-action) text-white transition-opacity hover:opacity-90",
        className,
      )}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}
