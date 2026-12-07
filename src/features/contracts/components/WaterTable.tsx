import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import eyeIconUrl from "@/assets/images/icons/eye.svg";
import { useState } from "react";
import { waterRows, type Contract, type WaterRow } from "../data";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusChip } from "@/shared/components/StatusChip";
import { WaterMeterDialog } from "./WaterMeterDialog";

const PAGE_SIZE = 7;

const badgeClassName =
  "inline-flex items-center gap-1 rounded-full bg-(--dash-meta-chip) px-2 pt-1.5 pb-1 text-xs text-(--dash-muted)";

type WaterTableProps = {
  rows?: WaterRow[];
  isLoading?: boolean;
  /** The contract the meter readings belong to; its owner and branches fill the dialog. */
  contract?: Contract;
};

/** «آب و فاضلاب»: the meter readings recorded for the contract. */
export function WaterTable({ rows: rowsProp, isLoading, contract }: WaterTableProps = {}) {
  const [page, setPage] = useState(1);
  const [meterRow, setMeterRow] = useState<WaterRow | null>(null);
  const source = rowsProp ?? waterRows;
  const totalPages = Math.max(1, Math.ceil(source.length / PAGE_SIZE));

  const rows = source.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((row) => [
    <span className="whitespace-nowrap">{row.previous}</span>,
    <span className="whitespace-nowrap">{row.current}</span>,
    <span className="whitespace-nowrap">{row.consumption}</span>,
    <span className="whitespace-nowrap">{row.excess}</span>,
    <span className="whitespace-nowrap">{row.agent}</span>,
    <StatusChip className="h-5 w-20" tone="accent">
      ثبت شده
    </StatusChip>,
    <span className="font-bold whitespace-nowrap text-(--dash-danger)">{row.alerts}</span>,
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

  return (
    <div className="flex flex-col gap-3">
      <DataTable isLoading={isLoading}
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
        rows={rows}
      />

      <div className="px-2">
        <SimplePagination page={page} totalPages={totalPages} onPageChange={setPage} />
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
