import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import { Button, Popover } from "@heroui/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { formatJalaliParts, isValidJalaliDate, toJalali, type JalaliParts } from "@/lib/date";
import { useAutoPopoverPlacement } from "@/shared/hooks/useAutoPopoverPlacement";
import { JalaliCalendar } from "./JalaliCalendar";

type JalaliDateFieldProps = {
  /** Accessible name of the control. */
  label: string;
  placeholder?: string;
  /** A yyyy/mm/dd Jalali date, or an empty string while nothing is picked. */
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** Paints the field with the error border. */
  isInvalid?: boolean;
  isDisabled?: boolean;
  showCalendarIcon?: boolean;
};

function partsOf(value: string): JalaliParts {
  if (isValidJalaliDate(value)) {
    const [jy = 0, jm = 0, jd = 0] = value.split("/").map(Number);
    return { jy, jm, jd };
  }
  return toJalali(new Date());
}

/** A muted field that opens the Jalali calendar on click. */
export function JalaliDateField({
  label,
  placeholder = "انتخاب تاریخ",
  value,
  onChange,
  className,
  isInvalid,
  isDisabled = false,
  showCalendarIcon = false,
}: JalaliDateFieldProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [picked, setPicked] = useState<JalaliParts>(() => partsOf(value));
  const { maxHeight, placement } = useAutoPopoverPlacement(isOpen, triggerRef, contentRef);

  const handleOpenChange = (open: boolean) => {
    if (open) setPicked(partsOf(value));
    setOpen(open);
  };

  return (
    <Popover isOpen={isOpen} onOpenChange={handleOpenChange}>
        <Button
          ref={triggerRef}
          aria-expanded={isOpen}
          aria-label={label}
          className={cn(
            "relative h-9 w-full cursor-pointer justify-start rounded-[14px] border bg-(--field-muted) px-3 text-sm shadow-none disabled:cursor-not-allowed disabled:!opacity-100",
            showCalendarIcon && "pe-9",
            isDisabled
              ? "border-[#ECECEF] !bg-[#F8F8F8] text-(--dash-muted)"
              : isInvalid
                ? "border-danger"
                : "border-transparent",
            className,
          )}
          isDisabled={isDisabled}
          variant="ghost"
          onPress={() => handleOpenChange(!isOpen)}
        >
          <span className={cn("truncate", !value && "text-muted")} dir={value ? "ltr" : undefined}>
            {value || placeholder}
          </span>
          {showCalendarIcon && (
            <img
              alt=""
              aria-hidden
              className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 opacity-70"
              src={calendarIconUrl}
            />
          )}
        </Button>
        <Popover.Content
          ref={contentRef}
          className="w-[280px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl! bg-white shadow-(--box-shadow)"
          offset={8}
          placement={placement}
          style={{ maxHeight }}
          triggerRef={triggerRef}
        >
          <JalaliCalendar
            className="p-4"
            value={picked}
            onCancel={() => setOpen(false)}
            onConfirm={() => {
              onChange(formatJalaliParts(picked));
              setOpen(false);
            }}
            onSelect={setPicked}
          />
        </Popover.Content>
      </Popover>
  );
}
