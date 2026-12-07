import { useState } from "react";
import { wastewaterAlertRows, wastewaterAlertStatusStyles, type WastewaterAlertRow } from "../data";
import { DataTable } from "@/shared/components/DataTable";
import { StatusChip } from "@/shared/components/StatusChip";
import { SimplePagination } from "@/shared/components/SimplePagination";

const PAGE_SIZE = 8;

type WastewaterAlertsTableProps = {
  rows?: WastewaterAlertRow[];
  isLoading?: boolean;
};

/** «اخطارهای فاضلاب»: the wastewater warnings raised for the contract. */
export function WastewaterAlertsTable({ rows: rowsProp, isLoading }: WastewaterAlertsTableProps = {}) {
  const [page, setPage] = useState(1);
  const source = rowsProp ?? wastewaterAlertRows;
  const totalPages = Math.max(1, Math.ceil(source.length / PAGE_SIZE));

  const rows = source.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((row) => {
    const status = wastewaterAlertStatusStyles[row.status];

    return [
      <span className="font-bold whitespace-nowrap">{row.agent}</span>,
      <span className="whitespace-nowrap">{row.description}</span>,
      <StatusChip tone={status.tone}>{status.label}</StatusChip>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.date}
      </span>,
    ];
  });

  return (
    <div className="flex flex-col gap-3">
      <DataTable isLoading={isLoading}
        columns={["نام مأمور ثبت کننده", "توضیحات", "وضعیت", "تاریخ"]}
        headerDividers
        minWidthClassName="min-w-[820px]"
        rows={rows}
      />

      <div className="px-2">
        <SimplePagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
}
