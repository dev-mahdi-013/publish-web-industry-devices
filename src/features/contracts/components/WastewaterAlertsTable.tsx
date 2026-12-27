import type { ReactNode } from "react";
import { wastewaterAlertRows, wastewaterAlertStatusStyles, type WastewaterAlertRow } from "../data";
import { DataTable } from "@/shared/components/DataTable";
import { StatusChip } from "@/shared/components/StatusChip";
import { SimplePagination } from "@/shared/components/SimplePagination";
import type { TablePager } from "@/shared/types/api";

type WastewaterAlertsTableProps = {
  /** The page the service was asked for; the rows are already that page. */
  rows?: WastewaterAlertRow[];
  isLoading?: boolean;
  pager: TablePager;
  /** Rows of the endless mobile feed, which holds every page read so far. */
  mobileRows?: WastewaterAlertRow[];
  /** Sentinel of the endless mobile feed. */
  mobileFooter?: ReactNode;
  hiddenColumns?: Set<number>;
};

/** «اخطارهای فاضلاب»: the wastewater warnings raised for the contract. */
export function WastewaterAlertsTable({
  rows: source = wastewaterAlertRows,
  isLoading,
  pager,
  mobileRows: mobileSource,
  mobileFooter,
  hiddenColumns,
}: WastewaterAlertsTableProps) {
  const cellsOf = (list: WastewaterAlertRow[]) =>
    list.map((row) => {
    const status = wastewaterAlertStatusStyles[row.status];

    return [
      <span className="whitespace-nowrap">{row.agent}</span>,
      <span className="whitespace-nowrap">{row.description}</span>,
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
        columns={["نام مأمور ثبت کننده", "توضیحات", "وضعیت", "تاریخ"]}
        headerDividers
        minWidthClassName="min-w-[820px]"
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
