import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import eyeIconUrl from "@/assets/images/icons/eye.svg";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { BillRow } from "../data";
import { SelectionCircle } from "./SelectionCircle";

const badgeClassName =
  "inline-flex items-center gap-1 rounded-full bg-(--dash-meta-chip) px-2 pt-1.5 pb-1 text-xs text-(--dash-muted)";

type BillsTableProps = {
  rows: BillRow[];
  onViewMeter?: (row: BillRow) => void;
  selected?: ReadonlySet<number>;
  onSelectedChange?: (selected: Set<number>) => void;
};

/** «مشاهده قبض»: the bill readings of every company. */
export function BillsTable({ rows, onViewMeter, selected, onSelectedChange }: BillsTableProps) {
  const selectable = Boolean(selected && onSelectedChange);
  const allSelected = selectable && rows.length > 0 && rows.every((row) => selected!.has(row.id));
  const someSelected = selectable && rows.some((row) => selected!.has(row.id));

  const toggle = (id: number) => {
    if (!selected || !onSelectedChange) return;
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectedChange(next);
  };

  const toggleAll = () => {
    if (!selected || !onSelectedChange) return;
    if (allSelected) {
      const next = new Set(selected);
      rows.forEach((row) => next.delete(row.id));
      onSelectedChange(next);
      return;
    }
    onSelectedChange(new Set([...selected, ...rows.map((row) => row.id)]));
  };

  const cells = rows.map((row) => [
    ...(selectable
      ? [
          <SelectionCircle
            key={`select-${row.id}`}
            isSelected={selected!.has(row.id)}
            label={`انتخاب ${row.company}`}
            onChange={() => toggle(row.id)}
          />,
        ]
      : []),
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
        ...(selectable
          ? [
              <SelectionCircle
                key="select-all"
                isIndeterminate={someSelected && !allSelected}
                isSelected={allSelected}
                label="انتخاب همه"
                onChange={toggleAll}
              />,
            ]
          : []),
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
      minWidthClassName={selectable ? "min-w-[1130px]" : "min-w-[1080px]"}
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
