import logoUrl from "@/assets/images/brand/logo.svg";
import whiteLogoUrl from "@/assets/images/brand/login-logo.svg";
import { cn } from "@/lib/cn";

type IndustryBrandLogoProps = {
  className?: string;
  variant?: "orange" | "white";
  logoClassName?: string;
};

/** The "Hodhod Industry services" lockup used in the sidebar footer and on the login screen. */
export function IndustryBrandLogo({ className, variant = "orange", logoClassName }: IndustryBrandLogoProps) {
  const isWhite = variant === "white";

  return (
    <div className={cn("flex flex-col items-center gap-1.5", className)}>
      <img
        alt="Hodhod"
        className={cn("h-16 w-auto shrink-0 select-none", logoClassName)}
        draggable={false}
        src={isWhite ? whiteLogoUrl : logoUrl}
      />
      <span
        className={cn(
          "text-[10px] leading-none tracking-[0.14em]",
          isWhite ? "text-white/85" : "text-[#FF8000]",
        )}
      >
        Industry services
      </span>
    </div>
  );
}
