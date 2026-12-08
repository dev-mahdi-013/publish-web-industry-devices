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
};

/** «اخطارهای فاضلاب»: the wastewater warnings raised for the contract. */
export function WastewaterAlertsTable({
  rows: source = wastewaterAlertRows,
  isLoading,
  pager,
}: WastewaterAlertsTableProps) {
  const rows = source.map((row) => {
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
      <DataTable
        isLoading={isLoading}
        columns={["نام مأمور ثبت کننده", "توضیحات", "وضعیت", "تاریخ"]}
        headerDividers
        minWidthClassName="min-w-[820px]"
        rows={rows}
      />

      <div className="px-2">
        <SimplePagination {...pager} />
      </div>
    </div>
  );
}
