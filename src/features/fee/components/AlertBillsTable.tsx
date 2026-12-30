import { useState } from "react";
import { Spinner } from "@heroui/react";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/http";
import { wastewaterAlertStatusStyles } from "@/features/contracts/data";
import { DataTable } from "@/shared/components/DataTable";
import { FeedLoader, MobileField } from "@/shared/components/MobileFeed";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusChip } from "@/shared/components/StatusChip";
import {
  type PageControl,
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import type { AlertBillFilters, BillTableFilterStatus } from "../api/bills.api";
import {
  billTabLabels,
  type AlertBillRow,
  emptyBillsMessage,
} from "../data";
import { useAlertBills } from "../hooks/useFeeBills";
import { SelectionCircle } from "./SelectionCircle";

type AlertBillsTableProps = {
  /** Free text the rows are filtered by. */
  query?: string;
  selected: ReadonlySet<number>;
  onSelectedChange: (selected: Set<number>) => void;
  /** Status picked in the table filter panel. */
  status?: BillTableFilterStatus;
  /** Filters picked in the table filter panel. */
  filters?: AlertBillFilters;
  /** The page kept in the URL by the page around it; the table falls back to its own. */
  pageControl?: PageControl;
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
          <MobileField label="تاریخ" isLtr value={row.date} />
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
  filters = {},
  pageControl,
}: AlertBillsTableProps) {
  const [ownPage, setOwnPage] = useState(1);
  const page = pageControl?.page ?? ownPage;
  const setPage = pageControl?.setPage ?? setOwnPage;
  const list = useAlertBills(status, query.trim(), true, filters);
  const feed = useServerFeed(list);

  // Moving to another page drops the selection picked on the previous one.
  const pager = {
    ...useServerPager(list, page, setPage),
    onPageChange: (next: number) => {
      setPage(next);
      onSelectedChange(new Set());
    },
  };

  // The page the pager asked the service for; mobile keeps its endless feed.
  const items = pageRowsOf(list, page);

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

  const rows = items.map((row) => {
    const rowStatus = wastewaterAlertStatusStyles[row.status];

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
      <StatusChip tone={rowStatus.tone}>{rowStatus.label}</StatusChip>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.date}
      </span>,
    ];
  });

  if (list.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
        <Spinner size="sm" />
        در حال دریافت اخطارهای فاضلاب...
      </div>
    );
  }

  if (list.isError) {
    return (
      <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
        {getErrorMessage(list.error, "دریافت اخطارهای فاضلاب انجام نشد")}
      </p>
    );
  }

  if (list.total === 0) {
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
          <SimplePagination {...pager} />
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:hidden">
        <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3">
          <SelectionCircle
            isIndeterminate={someSelected && !allSelected}
            isSelected={allSelected}
            label="انتخاب همه"
            onChange={toggleAll}
          />
          <span className="text-label text-(--dash-muted)">انتخاب همه</span>
        </div>

        {list.rows.map((row) => (
          <AlertCard
            key={row.id}
            isApproved={row.status === "approved"}
            isSelected={selected.has(row.id)}
            row={row}
            onToggle={() => toggle(row.id)}
          />
        ))}

        {feed.hasMore && (
          <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
        )}
      </div>
    </>
  );
}
