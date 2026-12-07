import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import eyeIconUrl from "@/assets/images/icons/eye.svg";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { BillRow } from "../data";

const badgeClassName =
  "inline-flex items-center gap-1 rounded-full bg-(--dash-meta-chip) px-2 pt-1.5 pb-1 text-xs text-(--dash-muted)";

/** «مشاهده قبض»: the bill readings of every company. */
export function BillsTable({ rows, onViewMeter }: { rows: BillRow[]; onViewMeter?: (row: BillRow) => void }) {
  const cells = rows.map((row) => [
    <span className="font-medium whitespace-nowrap">{row.company}</span>,
    <span className="font-medium whitespace-nowrap" dir="ltr">
      {row.code}
    </span>,
    <span className="font-medium whitespace-nowrap">{row.previous}</span>,
    <span className="whitespace-nowrap">{row.current}</span>,
    <span className="whitespace-nowrap">{row.consumption}</span>,
    <span className="whitespace-nowrap">{row.excess}</span>,
    <span className="whitespace-nowrap">{row.agent}</span>,
    <span className="font-medium whitespace-nowrap text-(--dash-danger)">{row.alerts}</span>,
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className={badgeClassName}>
        <img alt="" aria-hidden className=" size-2.5 shrink-0 -translate-y-0.5" src={clockIconUrl} />
        {row.time}
      </span>
      <span className={badgeClassName}>
        <img
          alt=""
          aria-hidden
          className=" size-2.5 shrink-0 -translate-y-0.5"
          src={calendarIconUrl}
        />
        {row.date}
      </span>
    </span>,
    <ActionIconButton label="مشاهده" onClick={() => onViewMeter?.(row)}>
      <img alt="" aria-hidden className=" size-[15px]" src={eyeIconUrl} />
    </ActionIconButton>,
  ]);

  return (
    <DataTable
      columns={[
        "نام شرکت",
        "کد تفصیلی",
        "کارکرد قبلی",
        "کارکرد فعلی",
        "مصرف آب",
        "مصرف مازاد",
        "توسط",
        "اخطار",
        "ایجاد",
        "عملیات",
      ]}
      headerDividers
      minWidthClassName="min-w-[1080px]"
      rows={cells}
    />
  );
}

/** The same bill as a card, for the mobile layout of the bills page. */
export function BillCard({ row }: { row: BillRow }) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="نام شرکت" value={row.company} />
        <MobileField isBold isLtr label="کد تفصیلی" value={row.code} />
        <MobileField isBold label="کارکرد قبلی" value={row.previous} />
        <MobileField label="کارکرد فعلی" value={row.current} />
        <MobileField label="مصرف آب" value={row.consumption} />
        <MobileField label="مصرف مازاد" value={row.excess} />
        <MobileField label="توسط" value={row.agent} />
        <MobileField label="اخطار" value={row.alerts} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="shrink-0 text-caption text-(--dash-muted)">ایجاد</span>
        <span className="flex items-center gap-2">
          <span className={badgeClassName}>
            <img
              alt=""
              aria-hidden
              className=" size-2.5 shrink-0 -translate-y-0.5"
              src={clockIconUrl}
            />
            {row.time}
          </span>
          <span className={badgeClassName}>
            <img
              alt=""
              aria-hidden
              className=" size-2.5 shrink-0 -translate-y-0.5"
              src={calendarIconUrl}
            />
            {row.date}
          </span>
        </span>
      </div>
    </article>
  );
}
