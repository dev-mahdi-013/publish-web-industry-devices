import decreaseBalanceUrl from "@/assets/images/icons/Decrease-Balance-Button.svg";
import increaseBalanceUrl from "@/assets/images/icons/Increase-Balance-Button.svg";
import { cn } from "@/lib/cn";
import { formatAmount, ledgerRows, type LedgerRow } from "../data";
import { DataTable } from "@/shared/components/DataTable";

type LedgerTableProps = {
  rows?: LedgerRow[];
  isLoading?: boolean;
  hiddenColumns?: Set<number>;
  headerAction?: React.ReactNode;
};

/** «گردش حساب»: money in and out of the contract account. */
export function LedgerTable({
  rows: rowsProp,
  isLoading,
  hiddenColumns,
  headerAction,
}: LedgerTableProps = {}) {
  const source = rowsProp ?? ledgerRows;
  const rows = source.map((row) => [
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap",
        row.direction === "in" ? "text-(--dash-success)" : "text-(--dash-danger)",
      )}
    >
      <img
        alt=""
        aria-hidden
        className="shrink-0"
        height={14}
        src={row.direction === "in" ? increaseBalanceUrl : decreaseBalanceUrl}
        width={14}
      />
      {formatAmount(row.amount)} ریال
    </span>,
    row.origin,
    row.description,
    row.allocated === null ? "-------" : `${formatAmount(row.allocated)} ریال`,
    <span className="whitespace-nowrap" dir="ltr">
      {row.date}
    </span>,
    <span className="whitespace-nowrap">{formatAmount(row.balance)} ریال</span>,
  ]);

  return (
    <DataTable isLoading={isLoading}
      hiddenColumns={hiddenColumns}
      columns={["", "منشأ", "توضیحات", "مبلغ تخصیصی", "تاریخ", "موجودی"]}
      headerAction={headerAction}
      minWidthClassName="min-w-[820px]"
      mobileCards
      rows={rows}
    />
  );
}
