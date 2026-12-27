import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";

const badgeClassName =
  "inline-flex items-center gap-1 rounded-full bg-(--dash-meta-chip) px-2 py-1 text-xs text-(--dash-muted)";

/** Date and time of a record as the meta chips of the design, time first; without a time only the date shows. */
export function DateTimeBadges({
  date,
  time,
  dateClassName,
}: {
  date: string;
  time?: string;
  dateClassName?: string;
}) {
  return (
    <span className="flex  items-center gap-2 whitespace-nowrap">
      {time && (
        <span className={badgeClassName}>
          <img alt="" aria-hidden className="size-2.5 mt-[-2px]" src={clockIconUrl} />
          <span className="mt-[2px]" dir="ltr">
            {time}
          </span>
        </span>
      )}
      <span
        className={
          dateClassName ? `${badgeClassName} ${dateClassName}` : badgeClassName
        }
      >
        <img alt="" aria-hidden className="size-2.5 mt-[-2px]" src={calendarIconUrl} />
        <span className="mt-[2px]" dir="ltr">
          {date}
        </span>
      </span>
    </span>
  );
}

/** Splits a «date - time» string (like 1405/08/17 - 13:51) for DateTimeBadges. */
export function splitDateTime(value: string) {
  const [date = "", time = ""] = value.split(" - ");
  return { date, time };
}
