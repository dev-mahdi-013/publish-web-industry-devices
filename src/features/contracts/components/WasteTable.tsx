import type { ReactNode } from "react";
import { formatAmount, wasteRows, wasteStatusStyles, type WasteRow } from "../data";
import { DataTable } from "@/shared/components/DataTable";
import { StatusChip } from "@/shared/components/StatusChip";
import { SimplePagination } from "@/shared/components/SimplePagination";
import type { TablePager } from "@/shared/types/api";

type WasteTableProps = {
  /** The page the service was asked for; the rows are already that page. */
  rows?: WasteRow[];
  isLoading?: boolean;
  pager: TablePager;
  /** Rows of the endless mobile feed, which holds every page read so far. */
  mobileRows?: WasteRow[];
  /** Sentinel of the endless mobile feed. */
  mobileFooter?: ReactNode;
  hiddenColumns?: Set<number>;
};

/** «زباله و نخاله»: the waste services recorded for the contract. */
export function WasteTable({
  rows: source = wasteRows,
  isLoading,
  pager,
  mobileRows: mobileSource,
  mobileFooter,
  hiddenColumns,
}: WasteTableProps) {
  const cellsOf = (list: WasteRow[]) =>
    list.map((row) => {
    const status = wasteStatusStyles[row.status];

    return [
      <span className="whitespace-nowrap">{row.wasteCount}</span>,
      <span className="whitespace-nowrap">{row.debrisCount}</span>,
      <span className="whitespace-nowrap">{formatAmount(row.wasteCost)} ریال</span>,
      <span className="whitespace-nowrap">{formatAmount(row.debrisCost)} ریال</span>,
      <StatusChip tone={status.tone}>{status.label}</StatusChip>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.date}
      </span>,
    ];
    });

  const rows = cellsOf(source);

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        isLoading={isLoading}
        hiddenColumns={hiddenColumns}
        columns={["تعداد زباله", "تعداد نخاله", "هزینه زباله", "هزینه نخاله", "وضعیت", "تاریخ"]}
        headerDividers
        minWidthClassName="min-w-[900px]"
        mobileCards
        mobileFooter={mobileFooter}
        mobileRows={cellsOf(mobileSource ?? source)}
        rows={rows}
      />

      <div className="hidden px-2 lg:block">
        <SimplePagination {...pager} />
      </div>
    </div>
  );
}
