import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import eyeIconUrl from "@/assets/images/icons/eye.svg";
import { useState, type ReactNode } from "react";
import { waterRows, waterStatusStyles, type Contract, type WaterRow } from "../data";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusChip } from "@/shared/components/StatusChip";
import type { TablePager } from "@/shared/types/api";
import { WaterMeterDialog } from "./WaterMeterDialog";

const badgeClassName =
  "inline-flex items-center gap-1 rounded-full bg-(--dash-meta-chip) px-2 pt-1.5 pb-1 text-xs text-(--dash-muted)";

type WaterTableProps = {
  rows?: WaterRow[];
  isLoading?: boolean;
  /** The contract the meter readings belong to; its owner and branches fill the dialog. */
  contract?: Contract;
  /** Page the service was asked for; the rows above are already that page. */
  pager: TablePager;
  /** Rows of the endless mobile feed, which holds every page read so far. */
  mobileRows?: WaterRow[];
  /** Sentinel of the endless mobile feed. */
  mobileFooter?: ReactNode;
  hiddenColumns?: Set<number>;
};

/** «آب و فاضلاب»: the meter readings recorded for the contract. */
export function WaterTable({
  rows: source = waterRows,
  isLoading,
  contract,
  pager,
  mobileRows: mobileSource,
  mobileFooter,
  hiddenColumns,
}: WaterTableProps) {
  const [meterRow, setMeterRow] = useState<WaterRow | null>(null);

  const cellsOf = (list: WaterRow[]) => list.map((row) => [
    <span className="whitespace-nowrap">{row.previous}</span>,
    <span className="whitespace-nowrap">{row.current}</span>,
    <span className="whitespace-nowrap">{row.consumption}</span>,
    <span className="whitespace-nowrap">{row.excess}</span>,
    <span className="whitespace-nowrap">{row.agent}</span>,
    <StatusChip className="h-5 w-20" tone={waterStatusStyles[row.status].tone}>
      {waterStatusStyles[row.status].label}
    </StatusChip>,
    <span className="whitespace-nowrap text-(--dash-danger)">{row.alerts}</span>,
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className={badgeClassName}>
        <img alt="" aria-hidden className=" size-2.5 shrink-0 -translate-y-0.5" src={clockIconUrl} />
        {row.time}
      </span>
      <span className={badgeClassName}>
        <img alt="" aria-hidden className=" size-2.5 shrink-0 -translate-y-0.5" src={calendarIconUrl} />
        {row.date}
      </span>
    </span>,
    <ActionIconButton label="مشاهده" onClick={() => setMeterRow(row)}>
      <img alt="" aria-hidden className=" size-[15px]" src={eyeIconUrl} />
    </ActionIconButton>,
  ]);

  const rows = cellsOf(source);

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        isLoading={isLoading}
        hiddenColumns={hiddenColumns}
        columns={[
          "کارکرد قبلی",
          "کارکرد فعلی",
          "مصرف آب",
          "مصرف مازاد",
          "توسط",
          "وضعیت",
          "اخطار",
          "ایجاد",
          "عملیات",
        ]}
        headerDividers
        minWidthClassName="min-w-[980px]"
        mobileCards
        mobileFooter={mobileFooter}
        mobileRows={cellsOf(mobileSource ?? source)}
        rows={rows}
      />

      <div className="hidden px-2 lg:block">
        <SimplePagination {...pager} />
      </div>

      <WaterMeterDialog
        row={meterRow}
        contract={contract}
        onOpenChange={(isOpen) => {
          if (!isOpen) setMeterRow(null);
        }}
      />
    </div>
  );
}
