import printerIconUrl from "@/assets/images/icons/printer.svg";
import { useState } from "react";
import { formatAmount, invoiceRows, type InvoiceRow, type InvoiceStatus } from "../data";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusChip, type StatusTone } from "@/shared/components/StatusChip";
import { InvoiceDialog } from "./InvoiceDialog";

const PAGE_SIZE = 6;

const statusStyles: Record<InvoiceStatus, { label: string; tone: StatusTone }> = {
  settling: { label: "در حال تکمیل", tone: "warning" },
  settled: { label: "تسویه", tone: "success" },
  unpaid: { label: "عدم پرداخت", tone: "danger" },
};

type InvoicesTableProps = {
  rows?: InvoiceRow[];
  isLoading?: boolean;
};

/** «فاکتورها»: the invoices issued for the contract. */
export function InvoicesTable({ rows: rowsProp, isLoading }: InvoicesTableProps = {}) {
  const [page, setPage] = useState(1);
  const [invoiceRow, setInvoiceRow] = useState<InvoiceRow | null>(null);
  const source = rowsProp ?? invoiceRows;
  const totalPages = Math.max(1, Math.ceil(source.length / PAGE_SIZE));
  const pageRows = source.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const rows = pageRows.map((row) => {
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

  return (
    <div className="flex flex-col gap-3">
      <DataTable isLoading={isLoading}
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
        rows={rows}
      />

      <div className="px-2">
        <SimplePagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <InvoiceDialog row={invoiceRow} onOpenChange={(isOpen) => !isOpen && setInvoiceRow(null)} />
    </div>
  );
}
