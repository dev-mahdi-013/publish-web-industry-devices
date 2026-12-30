import { useState } from "react";
import { Spinner } from "@heroui/react";
import { isValidJalaliDate, jalaliToDate } from "@/lib/date";
import { getErrorMessage } from "@/lib/http";
import { ListControls } from "@/shared/components/ListControls";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SimplePagination } from "@/shared/components/SimplePagination";
import type { TableFilterField } from "@/shared/components/TableFilterPanel";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useExportDownload } from "@/shared/hooks/useExportDownload";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { exportExitBills } from "../api/exit-bill.api";
import { ExitBillDetailDialog } from "../components/ExitBillDetailDialog";
import { ExitBillCard, ExitBillsTable } from "../components/ExitBillsTable";
import { cargoLabels, carModelLabels, type ExitBillRow } from "../data";
import { useExitBills } from "../hooks/useExitBills";

const exitBillStatusFilterOptions = [
  { id: "1", label: "در انتظار خروج" },
  { id: "2", label: "خارج شده" },
];

const carTypeFilterOptions = Object.entries(carModelLabels).map(([id, label]) => ({ id, label }));
const cargoTypeFilterOptions = Object.entries(cargoLabels).map(([id, label]) => ({ id, label }));

const exitBillFilterFields: readonly TableFilterField[] = [
  { id: "car", label: "نوع خودرو", options: carTypeFilterOptions },
  { id: "cargo", label: "نوع بار", options: cargoTypeFilterOptions },
  { id: "state", label: "وضعیت", options: exitBillStatusFilterOptions },
  { id: "date", label: "تاریخ", type: "date" },
];

const exitBillSortOptions = [
  { id: "1", label: "جدیدترین" },
  { id: "2", label: "قدیمی‌ترین" },
];

function exitBillDateRange(value: string | undefined): { from?: number; to?: number } {
  if (!value) return {};
  const [fromText = "", toText = ""] = value.split("|");
  const parse = (text: string) => {
    if (!isValidJalaliDate(text)) return undefined;
    const [jy = 0, jm = 0, jd = 0] = text.split("/").map(Number);
    return jalaliToDate({ jy, jm, jd }).getTime();
  };
  const from = parse(fromText);
  const toDay = parse(toText);
  return { from, to: toDay === undefined ? undefined : toDay + 24 * 60 * 60 * 1000 - 1 };
}

/** «لیست قبض های خروج»: the exit bills recorded for the companies of the town. */
export function ExitBillPage() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState("");
  // The page lives in the URL, so the browser's back button restores it.
  const [page, setPage] = useUrlPage();
  const [selected, setSelected] = useState<ExitBillRow | null>(null);
  const exportFile = useExportDownload();

  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;
  const dateRange = exitBillDateRange(filters.date);
  const apiFilters = {
    carType: filters.car ? Number(filters.car) : undefined,
    cargoType: filters.cargo ? Number(filters.cargo) : undefined,
    state: filters.state ? Number(filters.state) : undefined,
    ...dateRange,
    sort: sort ? Number(sort) : undefined,
  };

  const list = useExitBills(debouncedQuery, apiFilters);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageRows = pageRowsOf(list, page);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <h1 className="text-body font-medium text-(--dash-ink)">لیست قبض های خروج</h1>

            <ListControls
              filterFields={exitBillFilterFields}
              filterValues={filters}
              isDownloading={exportFile.isDownloading}
              query={query}
              searchClassName="w-full xl:w-[240px] 2xl:w-[300px]"
              sort={sort}
              sortOptions={exitBillSortOptions}
              onApplyFilters={(next) => {
                setFilters(next);
                setPage(1);
              }}
              onClearFilters={() => {
                setFilters({});
                setPage(1);
              }}
              onDownload={() => {
                void exportFile.download(
                  () =>
                    exportExitBills({
                      searchKeyword: debouncedQuery,
                      ...apiFilters,
                    }),
                  "exit_bills_export.xlsx",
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
          </div>

          {list.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت قبض های خروج...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت قبض های خروج انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              قبض خروجی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <ExitBillsTable rows={pageRows} onView={setSelected} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((row) => (
                  <ExitBillCard key={row.id} onView={setSelected} row={row} />
                ))}

                {feed.hasMore && (
                  <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
                )}
              </div>
            </>
          )}

          <div className="hidden px-2 lg:block">
            <SimplePagination {...pager} />
          </div>
        </div>
      </section>

      <ExitBillDetailDialog
        row={selected}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelected(null);
        }}
      />
    </div>
  );
}
