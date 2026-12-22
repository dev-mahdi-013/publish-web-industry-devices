import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import eyeIconUrl from "@/assets/images/icons/eye.svg";
import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { TechnicalWaterBillRow } from "../api/technical-water-sewage.api";

const badgeClassName =
  "inline-flex items-center gap-1 rounded-full bg-(--dash-meta-chip) px-2 pt-1.5 pb-1 text-xs text-(--dash-muted)";

function RowActions({ onView, onEdit }: { onView: () => void; onEdit: () => void }) {
  return (
    <span className="flex w-full flex-col items-stretch gap-1.5 whitespace-nowrap lg:w-auto lg:flex-row lg:items-center">
      <Button
        className="w-full lg:w-auto"
        size="sm"
        onPress={onEdit}
      >
        ویرایش
      </Button>
      <Button
        className="w-full gap-1 lg:w-auto"
        size="sm"
        onPress={onView}
      >
        <img alt="" aria-hidden className="size-3" src={eyeIconUrl} />
        مشاهده
      </Button>
    </span>
  );
}

export function TechnicalWaterSewageTable({
  rows: source,
  isLoading,
  pager,
  onView,
  onEdit,
}: {
  rows: TechnicalWaterBillRow[];
  isLoading: boolean;
  pager: ReactNode;
  onView: (row: TechnicalWaterBillRow) => void;
  onEdit: (row: TechnicalWaterBillRow) => void;
}) {
  const cellsOf = (list: TechnicalWaterBillRow[]) =>
    list.map((row) => [
      <span className="font-medium whitespace-nowrap">{row.company}</span>,
      <span className="font-medium whitespace-nowrap" dir="ltr">
        {row.code}
      </span>,
      <span className="whitespace-nowrap">{row.previous}</span>,
      <span className="whitespace-nowrap">{row.current}</span>,
      <span className="whitespace-nowrap">{row.consumption}</span>,
      <span className="whitespace-nowrap">{row.excess}</span>,
      <span className="whitespace-nowrap">{row.agent}</span>,
      <span className="whitespace-nowrap font-medium text-(--dash-danger)">{row.alerts}</span>,
      <span className="flex items-center gap-2 whitespace-nowrap">
        <span className={badgeClassName}>
          <img alt="" aria-hidden className="size-2.5 shrink-0 -translate-y-0.5" src={clockIconUrl} />
          {row.time}
        </span>
        <span className={badgeClassName}>
          <img alt="" aria-hidden className="size-2.5 shrink-0 -translate-y-0.5" src={calendarIconUrl} />
          {row.date}
        </span>
      </span>,
      <RowActions onEdit={() => onEdit(row)} onView={() => onView(row)} />,
    ]);

  return (
    <div className="flex flex-col gap-3">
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
      emptyMessage="موردی برای این واحد ثبت نشده است."
      headerDividers
      isLoading={isLoading}
      minWidthClassName="min-w-[1080px]"
        rows={cellsOf(source)}
      />
      {pager}
    </div>
  );
}

export function TechnicalWaterSewageCard({ row, onView, onEdit }: { row: TechnicalWaterBillRow; onView: (row: TechnicalWaterBillRow) => void; onEdit: (row: TechnicalWaterBillRow) => void }) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="نام شرکت" value={row.company} />
        <MobileField isLtr label="کد تفصیلی" value={row.code} />
        <MobileField label="کارکرد قبلی" value={row.previous} />
        <MobileField label="کارکرد فعلی" value={row.current} />
        <MobileField label="مصرف آب" value={row.consumption} />
        <MobileField label="مصرف مازاد" value={row.excess} />
        <MobileField label="توسط" value={row.agent} />
        <MobileField label="اخطار" value={row.alerts} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">ایجاد</span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className={badgeClassName}>
              <img alt="" aria-hidden className="size-2.5 shrink-0 -translate-y-0.5" src={clockIconUrl} />
              {row.time}
            </span>
            <span className={badgeClassName}>
              <img alt="" aria-hidden className="size-2.5 shrink-0 -translate-y-0.5" src={calendarIconUrl} />
              {row.date}
            </span>
          </span>
        </div>
      </div>

      <div className="flex w-full flex-col items-stretch gap-1.5">
        <Button className="w-full" size="sm" onPress={() => onEdit(row)}>
          ویرایش
        </Button>
        <Button className="w-full gap-1" size="sm" onPress={() => onView(row)}>
          <img alt="" aria-hidden className="size-3" src={eyeIconUrl} />
          مشاهده
        </Button>
      </div>
    </article>
  );
}
