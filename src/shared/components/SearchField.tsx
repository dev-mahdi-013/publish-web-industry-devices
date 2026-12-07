import { MagnifierIcon } from "@solar-icons/react/linear/magnifier";
import { FieldError, Input, TextField } from "@heroui/react";
import { cn } from "@/lib/cn";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
  errorMessage?: string | null;
  /** The compact muted field dialogs use instead of the white field of the list headers. */
  isMuted?: boolean;
  /** Soft white of the bills toolbar instead of the plain white of the other list headers. */
  isSoft?: boolean;
  /** Smaller placeholder of the bills toolbar. */
  isCompactText?: boolean;
  rounded?: "full" | "xl";
};

export function SearchField({
  value,
  onChange,
  className,
  placeholder = "جستجو",
  autoFocus,
  errorMessage,
  isMuted = false,
  isSoft = false,
  isCompactText = false,
  rounded = "full",
}: SearchFieldProps) {
  return (
    <div className={cn("relative ", className)}>
      <TextField
        aria-label={placeholder}
        autoFocus={autoFocus}
        className="w-full"
        isInvalid={!!errorMessage}
        value={value}
        onChange={onChange}
      >
        <Input
          className={cn(
            rounded === "full" ? "rounded-full" : "rounded-xl",
            isCompactText ? "ps-9 text-xs shadow-none" : "ps-9 text-sm shadow-none",
            isMuted
              ? "h-9 bg-(--field-muted)"
              : isSoft
                ? "h-9 bg-(--dash-field-soft)"
                : "h-9 bg-white",
          )}
          placeholder={placeholder}
        />
        {/* Overlaid rather than stacked, so the hint never pushes the toolbar or the list down. */}
        <FieldError className="pointer-events-none absolute start-0 top-full z-20 mt-1 w-max max-w-full rounded-lg bg-white px-2 py-1 shadow-(--box-shadow)">
          {errorMessage}
        </FieldError>
      </TextField>
      <MagnifierIcon
        className={cn(
          "pointer-events-none absolute start-3 size-4 top-[18px] -translate-y-1/2",
          isSoft ? "text-(--dash-ring)" : "text-muted",
        )}
      />
    </div>
  );
}
