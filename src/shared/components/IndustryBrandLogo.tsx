import logoUrl from "@/assets/images/brand/logo.svg";
import whiteLogoUrl from "@/assets/images/brand/login-logo.svg";
import { cn } from "@/lib/cn";

type IndustryBrandLogoProps = {
  className?: string;
  variant?: "orange" | "white";
  logoClassName?: string;
  /** Line under the mark; the sidebar names the product, the auth panel keeps the brand line. */
  label?: string;
};

/** The "Hodhod Industry services" lockup used in the sidebar footer and on the login screen. */
const BRAND_LABEL = "Industry services";

export function IndustryBrandLogo({ className, variant = "orange", logoClassName, label }: IndustryBrandLogoProps) {
  const isWhite = variant === "white";
  // An empty `label` drops the line entirely, leaving only the mark.
  const shownLabel = label ?? BRAND_LABEL;

  return (
    <div className={cn("flex flex-col items-center gap-1.5", className)}>
      <img
        alt="Hodhod"
        className={cn("h-16 w-auto shrink-0 select-none", logoClassName)}
        draggable={false}
        src={isWhite ? whiteLogoUrl : logoUrl}
      />
      {shownLabel ? (
        <span
          className={cn(
            "text-center text-[10px] leading-none",
            label ? "tracking-normal" : "tracking-[0.14em]",
            isWhite ? "text-white/85" : "text-[#FF8000]",
          )}
        >
          {shownLabel}
        </span>
      ) : null}
    </div>
  );
}
