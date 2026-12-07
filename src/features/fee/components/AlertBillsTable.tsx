import { useState } from "react";
import { Spinner } from "@heroui/react";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/http";
import { wastewaterAlertStatusStyles } from "@/features/contracts/data";
import { DataTable } from "@/shared/components/DataTable";
import { FeedLoader, MobileField } from "@/shared/components/MobileFeed";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusChip } from "@/shared/components/StatusChip";
import { useMobileFeed } from "@/shared/hooks/useMobileFeed";
import {
  BILL_PAGE_SIZE,
  billTabLabels,
  type AlertBillRow,
  type BillStatusFilter,
  emptyBillsMessage,
} from "../data";
import { useAlertBills } from "../hooks/useFeeBills";
import { SelectionCircle } from "./SelectionCircle";

type AlertBillsTableProps = {
  /** Free text the rows are filtered by. */
  query?: string;
  selected: ReadonlySet<number>;
  onSelectedChange: (selected: Set<number>) => void;
  /** Status picked in the toolbar dropdown. */
  status?: BillStatusFilter;
};

function AlertCard({
  row,
  isSelected,
  isApproved,
  onToggle,
}: {
  row: AlertBillRow;
  isSelected: boolean;
  isApproved: boolean;
  onToggle: () => void;
}) {
  const status = wastewaterAlertStatusStyles[isApproved ? "approved" : row.status];

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-[20px] border bg-white p-4 transition-colors",
        isSelected ? "border-(--dash-action)" : "border-(--dash-border)",
      )}
    >
      <div className="flex items-start gap-3">
        <SelectionCircle
          isSelected={isSelected}
          label={`انتخاب اخطار ${row.company}`}
          onChange={onToggle}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <MobileField isBold label="نام شرکت" value={row.company} />
          <MobileField isBold isLtr label="کد تفصیلی" value={row.code} />
          <MobileField isBold label="نام مأمور ثبت کننده" value={row.agent} />
          <MobileField label="توضیحات" value={row.description} />
          <MobileField label="تاریخ" value={row.date} isLtr />
          <div className="flex items-center justify-between gap-3">
            <span className="shrink-0 text-caption text-(--dash-muted)">وضعیت</span>
            <StatusChip tone={status.tone}>{status.label}</StatusChip>
          </div>
        </div>
      </div>
    </article>
  );
}

/** «اخطارهای فاضلاب» of the bills page: the warning, its company and a row selector. */
export function AlertBillsTable({
  query = "",
  selected,
  onSelectedChange,
  status = "approved",
}: AlertBillsTableProps) {
  const [page, setPage] = useState(1);
  const { rows: alertBillRows, isLoading, isError, error } = useAlertBills(status, query.trim());

  // The search and the status run on the server, so the rows are already the matching ones.
  const items = alertBillRows;

  const totalPages = Math.max(1, Math.ceil(items.length / BILL_PAGE_SIZE));
  const { count, hasMore, isLoadingMore, sentinelRef } = useMobileFeed(
    items.length,
    BILL_PAGE_SIZE,
    query,
  );

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectedChange(next);
  };

  const allSelected = items.length > 0 && items.every((row) => selected.has(row.id));
  const someSelected = items.some((row) => selected.has(row.id));

  const toggleAll = () => {
    if (allSelected) {
      const next = new Set(selected);
      items.forEach((row) => next.delete(row.id));
      onSelectedChange(next);
      return;
    }
    onSelectedChange(new Set([...selected, ...items.map((row) => row.id)]));
  };

  const rows = items.slice((page - 1) * BILL_PAGE_SIZE, page * BILL_PAGE_SIZE).map((row) => {
    const status = wastewaterAlertStatusStyles[row.status];

    return [
      <SelectionCircle
        key={row.id}
        isSelected={selected.has(row.id)}
        label={`انتخاب اخطار ${row.company}`}
        onChange={() => toggle(row.id)}
      />,
      <span className="font-medium whitespace-nowrap">{row.company}</span>,
      <span className="font-medium whitespace-nowrap" dir="ltr">
        {row.code}
      </span>,
      <span className="font-medium whitespace-nowrap">{row.agent}</span>,
      <span className="whitespace-nowrap">{row.description}</span>,
      <StatusChip tone={status.tone}>{status.label}</StatusChip>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.date}
      </span>,
    ];
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
        <Spinner size="sm" />
        در حال دریافت اخطارهای فاضلاب...
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
        {getErrorMessage(error, "دریافت اخطارهای فاضلاب انجام نشد")}
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
        {emptyBillsMessage(billTabLabels.alerts, query)}
      </p>
    );
  }

  return (
    <>
      <div className="hidden flex-col gap-3 lg:flex">
        <DataTable
          columns={[
            <SelectionCircle
              key="select-all"
              isIndeterminate={someSelected && !allSelected}
              isSelected={allSelected}
              label="انتخاب همه"
              onChange={toggleAll}
            />,
            "نام شرکت",
            "کد تفصیلی",
            "نام مأمور ثبت کننده",
            "توضیحات",
            "وضعیت",
            "تاریخ",
          ]}
          headerDividers
          minWidthClassName="min-w-[1120px]"
          rows={rows}
        />

        <div className="px-2">
          {/* Moving to another page drops the selection picked on the previous one. */}
          <SimplePagination
            page={page}
            totalPages={totalPages}
            onPageChange={(next) => {
              setPage(next);
              onSelectedChange(new Set());
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:hidden">
        {(
          <>
            <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3">
              <SelectionCircle
                isIndeterminate={someSelected && !allSelected}
                isSelected={allSelected}
                label="انتخاب همه"
                onChange={toggleAll}
              />
              <span className="text-label text-(--dash-muted)">انتخاب همه</span>
            </div>

            {items.slice(0, count).map((row) => (
              <AlertCard
                key={row.id}
                isApproved={row.status === "approved"}
                isSelected={selected.has(row.id)}
                row={row}
                onToggle={() => toggle(row.id)}
              />
            ))}
          </>
        )}

        {hasMore && <FeedLoader sentinelRef={sentinelRef} isLoading={isLoadingMore} />}
      </div>
    </>
  );
}
