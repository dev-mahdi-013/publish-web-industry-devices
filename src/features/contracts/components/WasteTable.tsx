import { useState } from "react";
import { formatAmount, wasteRows, wasteStatusStyles, type WasteRow } from "../data";
import { DataTable } from "@/shared/components/DataTable";
import { StatusChip } from "@/shared/components/StatusChip";
import { SimplePagination } from "@/shared/components/SimplePagination";

const PAGE_SIZE = 8;

type WasteTableProps = {
  /** Free text the rows are filtered by; used by the bills page search field. */
  query?: string;
  /** Real rows from the town service; falls back to mock rows. */
  rows?: WasteRow[];
  isLoading?: boolean;
};

/** «زباله و نخاله»: the waste services recorded for the contract. */
export function WasteTable({ query = "", rows: rowsProp, isLoading }: WasteTableProps) {
  const [page, setPage] = useState(1);

  const source = rowsProp ?? wasteRows;
  const term = query.trim();
  const items = source.filter(
    (row) =>
      !term ||
      row.date.includes(term) ||
      wasteStatusStyles[row.status].label.includes(term) ||
      String(row.wasteCount).includes(term) ||
      String(row.debrisCount).includes(term),
  );

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));

  const rows = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((row) => {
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
      <DataTable isLoading={isLoading}
        columns={["تعداد زباله", "تعداد نخاله", "هزینه زباله", "هزینه نخاله", "وضعیت", "تاریخ"]}
        headerDividers
        minWidthClassName="min-w-[900px]"
        rows={rows}
      />

      <div className="px-2">
        <SimplePagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
}
