import printerIconUrl from "@/assets/images/icons/printer.svg";
import { useState, type ReactNode } from "react";
import { formatAmount, invoiceRows, type InvoiceRow, type InvoiceStatus } from "../data";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusChip, type StatusTone } from "@/shared/components/StatusChip";
import type { TablePager } from "@/shared/types/api";
import { InvoiceDialog } from "./InvoiceDialog";

const statusStyles: Record<InvoiceStatus, { label: string; tone: StatusTone }> = {
  settling: { label: "در حال تکمیل", tone: "warning" },
  settled: { label: "تسویه", tone: "success" },
  unpaid: { label: "عدم پرداخت", tone: "danger" },
};

type InvoicesTableProps = {
  /** The page the service was asked for; the rows are already that page. */
  rows?: InvoiceRow[];
  isLoading?: boolean;
  pager: TablePager;
  /** Rows of the endless mobile feed, which holds every page read so far. */
  mobileRows?: InvoiceRow[];
  /** Sentinel of the endless mobile feed. */
  mobileFooter?: ReactNode;
  hiddenColumns?: Set<number>;
};

/** «فاکتورها»: the invoices issued for the contract. */
export function InvoicesTable({
  rows: source = invoiceRows,
  isLoading,
  pager,
  mobileRows: mobileSource,
  mobileFooter,
  hiddenColumns,
}: InvoicesTableProps) {
  const [invoiceRow, setInvoiceRow] = useState<InvoiceRow | null>(null);

  const cellsOf = (list: InvoiceRow[]) =>
    list.map((row) => {
    const status = statusStyles[row.status];

    return [
      <span className="whitespace-nowrap">{row.subject}</span>,
      <span className="whitespace-nowrap">{formatAmount(row.amount)} ریال</span>,
      <span className="whitespace-nowrap">{formatAmount(row.paid)} ریال</span>,
      <StatusChip tone={status.tone}>{status.label}</StatusChip>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.settledAt}
      </span>,
      <span className="whitespace-nowrap">{row.period}</span>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.createdAt}
      </span>,
      <span className="whitespace-nowrap">{row.payments}</span>,
      <ActionIconButton label="پرینت فاکتور" onClick={() => setInvoiceRow(row)}>
        <img alt="" aria-hidden className=" size-[15px]" src={printerIconUrl} />
      </ActionIconButton>,
    ];
    });

  const rows = cellsOf(source);

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        isLoading={isLoading}
        hiddenColumns={hiddenColumns}
        columns={[
          "بابت",
          "مبلغ فاکتور",
          "مبلغ پرداخت شده",
          "وضعیت",
          "تاریخ تسویه",
          "دوره",
          "تاریخ ایجاد",
          "تعداد پرداختی",
          "پرینت فاکتور",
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

      <InvoiceDialog row={invoiceRow} onOpenChange={(isOpen) => !isOpen && setInvoiceRow(null)} />
    </div>
  );
}
