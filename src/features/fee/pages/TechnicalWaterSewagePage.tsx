import { Button, Spinner } from "@heroui/react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { ListControls } from "@/shared/components/ListControls";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useExportDownload } from "@/shared/hooks/useExportDownload";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import { waterSortOptions } from "../data";
import { TechnicalMeterDialog } from "@/features/dashboard/components/TechnicalMeterDialog";
import {
  exportTechnicalWaterBills,
  landOfBill,
  waterRowOfBill,
  type TechnicalWaterBillRow,
} from "../api/technical-water-sewage.api";
import {
  boolOfFilter,
  dateRangeOfFilter,
  stateNumberOfFilter,
  statusOfFilter,
  technicalWaterFilterFields,
} from "../table-filters";
import { TechnicalWaterSewageAddDialog } from "../components/TechnicalWaterSewageAddDialog";
import { TechnicalWaterSewageEditDialog } from "../components/TechnicalWaterSewageEditDialog";
import { TechnicalWaterSewageCard, TechnicalWaterSewageTable } from "../components/TechnicalWaterSewageTable";
import { useTechnicalWaterBills } from "../hooks/useTechnicalWaterSewage";

export function TechnicalWaterSewagePage() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({ state: "registered" });
  const [sort, setSort] = useState("");
  const [page, setPage] = useUrlPage();
  const exportFile = useExportDownload();
  const [viewRow, setViewRow] = useState<TechnicalWaterBillRow | null>(null);
  const [editRow, setEditRow] = useState<TechnicalWaterBillRow | null>(null);
  const [isNewOpen, setNewOpen] = useState(false);

  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const status = statusOfFilter(filters.state);
  const dateRange = dateRangeOfFilter(filters.date);
  const apiFilters = {
    branchSize: filters.branch ? Number(filters.branch) : undefined,
    ...dateRange,
    hasExcessWaterUsage: boolOfFilter(filters.excess),
    meterIsBroken: boolOfFilter(filters.broken),
    meterIsReset: boolOfFilter(filters.reset),
  };
  const list = useTechnicalWaterBills(status, debouncedQuery, sort, apiFilters);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  const pageItems = pageRowsOf(list, page);


  return (
    <div className="flex flex-col gap-4 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <h1 className="flex items-center gap-2 text-body font-medium text-(--dash-ink)">
            <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
            لیست کنتورخوانی آب و فاضلاب
          </h1>

          <div className="flex flex-col gap-2 xl:flex-row xl:flex-wrap xl:items-center xl:justify-end">
            <ListControls
              filterFields={technicalWaterFilterFields}
              filterValues={filters}
              isDownloading={exportFile.isDownloading}
              query={query}
              searchClassName="w-full xl:w-[220px] 2xl:w-[240px]"
              sort={sort}
              sortOptions={waterSortOptions}
              onApplyFilters={(next) => {
                setFilters(next);
                setPage(1);
              }}
              onClearFilters={() => {
                setFilters({ state: "registered" });
                setPage(1);
              }}
              onDownload={() => {
                void exportFile.download(
                  () =>
                    exportTechnicalWaterBills({
                      state: stateNumberOfFilter(filters.state),
                      searchKeyword: debouncedQuery,
                      sort: sort ? Number(sort) : undefined,
                      filters: apiFilters,
                    }),
                  "technical_water_sewage_export.xlsx",
                );
              }}
              onQueryChange={(value) => {
                setQuery(value);
                setPage(1);
              }}
              onSortChange={(next) => {
                setSort(next);
                setPage(1);
              }}
            />
            <Button
              className="h-9 shrink-0 rounded-full bg-(--dash-action) px-5 text-sm font-medium whitespace-nowrap text-white"
              onPress={() => setNewOpen(true)}
            >
              ثبت کارکرد کنتور
            </Button>
          </div>
        </header>

        <div className="mt-4">
          {list.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت کنتورخوانی‌ها...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت کنتورخوانی‌ها انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              موردی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
            <div className="hidden lg:block">
              <TechnicalWaterSewageTable
                isLoading={list.isLoading}
                pager={
                  <div className="hidden px-2 pt-4 lg:block">
                    <SimplePagination {...pager} />
                  </div>
                }
                rows={pageItems}
                onEdit={setEditRow}
                onView={setViewRow}
              />
            </div>

            <div className="flex flex-col gap-3 lg:hidden">
              {list.rows.map((row) => (
                <TechnicalWaterSewageCard key={row.id} row={row} onEdit={setEditRow} onView={setViewRow} />
              ))}

              {feed.hasMore && (
                <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
              )}
            </div>
            </>
          )}
        </div>
      </section>

      <TechnicalMeterDialog
        land={
          viewRow
            ? landOfBill(viewRow)
            : { id: "", code: "", meterage: "", owner: "", branches: [] }
        }
        row={viewRow ? waterRowOfBill(viewRow) : null}
        onOpenChange={(open) => {
          if (!open) setViewRow(null);
        }}
      />

      <TechnicalWaterSewageAddDialog
        isOpen={isNewOpen}
        onOpenChange={(open) => {
          if (!open) setNewOpen(false);
        }}
      />

      <TechnicalWaterSewageEditDialog
        editing={editRow}
        onOpenChange={(open) => {
          if (!open) setEditRow(null);
        }}
      />
    </div>
  );
}
