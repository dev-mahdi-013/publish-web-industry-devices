import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { Button, Popover } from "@heroui/react";
import {
  CalendarDate,
  GregorianCalendar,
  PersianCalendar,
  getDayOfWeek,
  getLocalTimeZone,
  isSameDay,
  parseDate,
  toCalendar,
  today,
} from "@internationalized/date";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { persianMonthName, persianWeekdays } from "@/lib/date";
import { useAutoPopoverPlacement } from "@/shared/hooks/useAutoPopoverPlacement";

const persianCalendar = new PersianCalendar();
const gregorianCalendar = new GregorianCalendar();

type PersianDateFieldProps = {
  label: string;
  /** A Gregorian ISO date (yyyy-MM-dd), or an empty string while nothing is picked. */
  value: string;
  onChange: (value: string) => void;
  className?: string;
  isInvalid?: boolean;
  minValue?: CalendarDate;
};

const pad2 = (value: number) => String(value).padStart(2, "0");

function toPersian(date: CalendarDate) {
  return toCalendar(date, persianCalendar);
}

function makePersianDate(jy: number, jm: number, jd: number) {
  return new CalendarDate(persianCalendar, jy, jm, jd);
}

function toIsoDate(date: CalendarDate) {
  const gregorian = toCalendar(date, gregorianCalendar);
  return `${gregorian.year}-${pad2(gregorian.month)}-${pad2(gregorian.day)}`;
}

function formatPersian(date: CalendarDate) {
  const persian = toPersian(date);
  return `${persian.year}/${pad2(persian.month)}/${pad2(persian.day)}`;
}

function initialDate(value: string) {
  if (value !== "") {
    try {
      return toPersian(parseDate(value));
    } catch {
      return toPersian(today(getLocalTimeZone()));
    }
  }
  return toPersian(today(getLocalTimeZone()));
}

/** A muted field that opens a Jalali calendar built on @internationalized/date. */
export function PersianDateField({ label, value, onChange, className, isInvalid, minValue }: PersianDateFieldProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [picked, setPicked] = useState<CalendarDate>(() => {
    const date = initialDate(value);
    return minValue && date.compare(minValue) < 0 ? minValue : date;
  });
  const [view, setView] = useState({ jy: picked.year, jm: picked.month });
  const { maxHeight, placement } = useAutoPopoverPlacement(isOpen, triggerRef, contentRef);

  const handleOpenChange = (open: boolean) => {
    if (open) {
      const initial = initialDate(value);
      const date = minValue && initial.compare(minValue) < 0 ? minValue : initial;
      setPicked(date);
      setView({ jy: date.year, jm: date.month });
    }
    setOpen(open);
  };

  const monthStart = makePersianDate(view.jy, view.jm, 1);
  const offset = getDayOfWeek(monthStart, "fa-IR", "sat");
  const gridStart = monthStart.subtract({ days: offset });
  const cells = Array.from({ length: 42 }, (_, index) => gridStart.add({ days: index }));

  const shiftMonth = (delta: number) => {
    const next = monthStart.add({ months: delta });
    setView({ jy: next.year, jm: next.month });
  };

  const headerClassName = "mb-3 flex items-center justify-between gap-2";
  const titleClassName = "cursor-pointer rounded-md px-1 text-sm font-bold";

  return (
    <div className="flex flex-col gap-2">
      <span className="text-start text-sm text-(--dash-ink)">{label}</span>
      <Popover isOpen={isOpen} onOpenChange={handleOpenChange}>
        <Button
          ref={triggerRef}
          aria-expanded={isOpen}
          aria-label={label}
          className={cn(
            "w-full cursor-pointer justify-start rounded-[11px] border bg-(--field-muted) px-3 text-sm font-normal shadow-none",
            isInvalid ? "border-danger" : "border-transparent",
            className,
          )}
          variant="ghost"
          onPress={() => handleOpenChange(!isOpen)}
        >
          <span className={cn(!value && "text-muted")} dir={value ? "ltr" : undefined}>
            {value ? formatPersian(parseDate(value)) : "انتخاب تاریخ"}
          </span>
        </Button>
        <Popover.Content
          ref={contentRef}
          className="w-[280px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl! bg-white shadow-(--box-shadow)"
          offset={8}
          placement={placement}
          style={{ maxHeight }}
          triggerRef={triggerRef}
        >
          <div className="p-4">
            <div className={headerClassName}>
              <div className="flex gap-1">
                <Button
                  isIconOnly
                  aria-label="ماه قبل"
                  className="size-8 min-w-8"
                  size="sm"
                  variant="ghost"
                  onPress={() => shiftMonth(-1)}
                >
                  <AltArrowRightIcon className="size-4" />
                </Button>
                <Button
                  isIconOnly
                  aria-label="ماه بعد"
                  className="size-8 min-w-8"
                  size="sm"
                  variant="ghost"
                  onPress={() => shiftMonth(1)}
                >
                  <AltArrowLeftIcon className="size-4" />
                </Button>
              </div>
              <span className={titleClassName}>
                {persianMonthName(view.jm)} <span dir="ltr">{view.jy}</span>
              </span>
            </div>

            <div className="grid grid-cols-7 gap-y-1 text-center text-caption text-muted">
              {persianWeekdays.map((day) => (
                <span key={day} className="py-1">
                  {day}
                </span>
              ))}
              {cells.map((date) => {
                const inMonth = date.month === view.jm;
                const selected = isSameDay(date, picked);
                const beforeMin = minValue ? date.compare(minValue) < 0 : false;

                return (
                  <Button
                    key={date.toString()}
                    className={cn(
                      "mx-auto flex size-8 min-w-0 items-center justify-center p-0 text-xs shadow-none",
                      inMonth && !beforeMin
                        ? "text-foreground hover:bg-(--field-muted)"
                        : "text-muted/40 hover:bg-transparent",
                      selected && "bg-accent font-bold text-white hover:bg-accent",
                    )}
                    isDisabled={!inMonth || beforeMin}
                    type="button"
                    variant="ghost"
                    onPress={() => setPicked(date)}
                  >
                    {date.day}
                  </Button>
                );
              })}
            </div>

            <div className="flex justify-start gap-2 pt-4">
              <Button
                className="rounded-full px-4"
                isDisabled={minValue ? picked.compare(minValue) < 0 : false}
                size="sm"
                onPress={() => {
                  onChange(toIsoDate(picked));
                  setOpen(false);
                }}
              >
                تأیید
              </Button>
              <Button className="rounded-full px-4" size="sm" variant="secondary" onPress={() => setOpen(false)}>
                لغو
              </Button>
            </div>
          </div>
        </Popover.Content>
      </Popover>
    </div>
  );
}
