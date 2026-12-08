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
};

/** «زباله و نخاله»: the waste services recorded for the contract. */
export function WasteTable({ rows: source = wasteRows, isLoading, pager }: WasteTableProps) {
  const rows = source.map((row) => {
    const status = wasteStatusStyles[row.status];

    return [
      <span className="font-bold whitespace-nowrap">{row.wasteCount}</span>,
      <span className="whitespace-nowrap">{row.debrisCount}</span>,
      <span className="whitespace-nowrap">{formatAmount(row.wasteCost)} ریال</span>,
      <span className="whitespace-nowrap">{formatAmount(row.debrisCost)} ریال</span>,
      <StatusChip tone={status.tone}>{status.label}</StatusChip>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.date}
      </span>,
    ];
  });

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        isLoading={isLoading}
        columns={["تعداد زباله", "تعداد نخاله", "هزینه زباله", "هزینه نخاله", "وضعیت", "تاریخ"]}
        headerDividers
        minWidthClassName="min-w-[900px]"
        rows={rows}
      />

      <div className="px-2">
        <SimplePagination {...pager} />
      </div>
    </div>
  );
}
