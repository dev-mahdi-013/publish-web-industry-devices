import { useState } from "react";
import { Spinner } from "@heroui/react";
import { formatAmount } from "@/features/contracts/data";
import { getErrorMessage } from "@/lib/http";
import { DataTable } from "@/shared/components/DataTable";
import { FeedLoader, MobileField } from "@/shared/components/MobileFeed";
import { SimplePagination } from "@/shared/components/SimplePagination";
import {
  type PageControl,
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import type { BillTableFilterStatus, WasteBillFilters } from "../api/bills.api";
import {
  billTabLabels,
  emptyBillsMessage,
  type WasteBillRow,
} from "../data";
import { useWasteBills } from "../hooks/useFeeBills";
import { SelectionCircle } from "./SelectionCircle";

/** The same waste record as a card, for the mobile layout of the bills page. */
function WasteBillCard({
  row,
  isSelected,
  onToggle,
}: {
  row: WasteBillRow;
  isSelected?: boolean;
  onToggle?: () => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex items-start gap-3">
        {onToggle && (
          <SelectionCircle
            isSelected={!!isSelected}
            label={`انتخاب ${row.company}`}
            onChange={onToggle}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <MobileField isBold label="نام شرکت" value={row.company} />
          <MobileField isBold isLtr label="کد تفصیلی" value={row.code} />
          <MobileField label="تعداد زباله" value={row.wasteCount} />
          <MobileField label="تعداد نخاله" value={row.debrisCount} />
          <MobileField label="هزینه زباله" value={`${formatAmount(row.wasteCost)} ریال`} />
          <MobileField label="هزینه نخاله" value={`${formatAmount(row.debrisCost)} ریال`} />
          <MobileField label="تاریخ" isLtr value={row.date} />
        </div>
      </div>
    </article>
  );
}

type WasteBillsTableProps = {
  /** Free text the rows are filtered by. */
  query?: string;
  /** Status picked in the table filter panel. */
  status?: BillTableFilterStatus;
  /** Sort order picked in the toolbar. */
  sort?: string;
  /** Date range picked in the table filter panel. */
  filters?: WasteBillFilters;
  /** The page kept in the URL by the page around it; the table falls back to its own. */
  pageControl?: PageControl;
  selected?: ReadonlySet<number>;
  onSelectedChange?: (selected: Set<number>) => void;
};

/** «زباله و نخاله» of the bills page: every company with its waste figures. */
export function WasteBillsTable({
  query = "",
  status = "approved",
  sort = "",
  filters = {},
  pageControl,
  selected,
  onSelectedChange,
}: WasteBillsTableProps) {
  const [ownPage, setOwnPage] = useState(1);
  const page = pageControl?.page ?? ownPage;
  const setPage = pageControl?.setPage ?? setOwnPage;
  const list = useWasteBills(status, query.trim(), true, sort, filters);
  const basePager = useServerPager(list, page, setPage);
  const pager = {
    ...basePager,
    onPageChange: (next: number) => {
      basePager.onPageChange(next);
      onSelectedChange?.(new Set());
    },
  };
  const feed = useServerFeed(list);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const items = pageRowsOf(list, page);
  const selectable = Boolean(selected && onSelectedChange);
  const allSelected = selectable && items.length > 0 && items.every((row) => selected!.has(row.id));
  const someSelected = selectable && items.some((row) => selected!.has(row.id));

  const toggle = (id: number) => {
    if (!selected || !onSelectedChange) return;
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectedChange(next);
  };

  const toggleAll = () => {
    if (!selected || !onSelectedChange) return;
    if (allSelected) {
      const next = new Set(selected);
      items.forEach((row) => next.delete(row.id));
      onSelectedChange(next);
      return;
    }
    onSelectedChange(new Set([...selected, ...items.map((row) => row.id)]));
  };

  const rows = items.map((row) => {
    return [
      ...(selectable
        ? [
            <SelectionCircle
              key={`select-${row.id}`}
              isSelected={selected!.has(row.id)}
              label={`انتخاب ${row.company}`}
              onChange={() => toggle(row.id)}
            />,
          ]
        : []),
      <span className="font-medium whitespace-nowrap">{row.company}</span>,
      <span className="font-medium whitespace-nowrap" dir="ltr">
        {row.code}
      </span>,
      <span className="whitespace-nowrap">{row.wasteCount}</span>,
      <span className="whitespace-nowrap">{row.debrisCount}</span>,
      <span className="whitespace-nowrap">{formatAmount(row.wasteCost)} ریال</span>,
      <span className="whitespace-nowrap">{formatAmount(row.debrisCost)} ریال</span>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.date}
      </span>,
    ];
  });

  if (list.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
        <Spinner size="sm" />
        در حال دریافت زباله و نخاله...
      </div>
    );
  }

  if (list.isError) {
    return (
      <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
        {getErrorMessage(list.error, "دریافت زباله و نخاله انجام نشد")}
      </p>
    );
  }

  if (list.total === 0) {
    return (
      <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
        {emptyBillsMessage(billTabLabels.waste, query)}
      </p>
    );
  }

  return (
    <>
      <div className="hidden flex-col gap-3 lg:flex">
        <DataTable
          columns={[
            ...(selectable
              ? [
                  <SelectionCircle
                    key="select-all"
                    isIndeterminate={someSelected && !allSelected}
                    isSelected={allSelected}
                    label="انتخاب همه"
                    onChange={toggleAll}
                  />,
                ]
              : []),
            "نام شرکت",
            "کد تفصیلی",
            "تعداد زباله",
            "تعداد نخاله",
            "هزینه زباله",
            "هزینه نخاله",
            "تاریخ",
          ]}
          headerDividers
          minWidthClassName={selectable ? "min-w-[1130px]" : "min-w-[1040px]"}
          rows={rows}
        />

        <div className="px-2">
          <SimplePagination {...pager} />
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:hidden">
        {selectable && (
          <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3">
            <SelectionCircle
              isIndeterminate={someSelected && !allSelected}
              isSelected={allSelected}
              label="انتخاب همه"
              onChange={toggleAll}
            />
            <span className="text-label text-(--dash-muted)">انتخاب همه</span>
          </div>
        )}

        {list.rows.map((row) => (
          <WasteBillCard
            key={row.id}
            isSelected={selected?.has(row.id)}
            row={row}
            onToggle={selectable ? () => toggle(row.id) : undefined}
          />
        ))}

        {feed.hasMore && (
          <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
        )}
      </div>
    </>
  );
}
