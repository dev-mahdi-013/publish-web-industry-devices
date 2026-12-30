import { useState } from "react";
import { Spinner } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { ListControls } from "@/shared/components/ListControls";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useExportDownload } from "@/shared/hooks/useExportDownload";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { exportGuardExitBills } from "../api/exit-bill.api";
import { ExitBillDetailDialog } from "../components/ExitBillDetailDialog";
import { GuardExitBillCard, GuardExitBillsTable } from "../components/GuardExitBillsTable";
import type { ExitBillRow } from "../data";
import {
  exitBillDateRange,
  exitBillSortOptions,
  guardExitBillFilterFields,
} from "../filters";
import { useGuardExitBills, useGuardExitBillAction } from "../hooks/useExitBills";

/** «گزارشگیری قبض خروج»: the exit bills of the guard, pending and recently accepted. */
export function ExitBillReportPage() {
  const tab = "pending" as const;
  const [query, setQuery] = useState("");
  const [page, setPage] = useUrlPage();
  const [selected, setSelected] = useState<ExitBillRow | null>(null);

  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState("");
  const exportFile = useExportDownload();

  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery.length >= 3 ? delayedQuery : "";

  const apiFilters = {
    carType: filters.car ? Number(filters.car) : undefined,
    cargoType: filters.cargo ? Number(filters.cargo) : undefined,
    ...exitBillDateRange(filters.date),
    sort: sort ? Number(sort) : undefined,
  };

  const list = useGuardExitBills(tab, debouncedQuery, apiFilters);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  const action = useGuardExitBillAction();

  const pageRows = pageRowsOf(list, page);
  const actionLabel = "تایید خروج";

  const handleAction = () => {
    if (!selected) return;
    action.mutate(
      { row: selected, tab },
      {
        onSuccess: () => setSelected(null),
      },
    );
  };

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <h1 className="flex items-center gap-2 whitespace-nowrap text-body font-medium text-(--dash-ink)">
              <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
              گزارشگیری قبض خروج
            </h1>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center xl:justify-end">
              <ListControls
                filterFields={guardExitBillFilterFields}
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
                      exportGuardExitBills({
                        searchKeyword: debouncedQuery,
                        ...apiFilters,
                        state: 1,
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
          ) : list.rows.length === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              "قبضی در انتظار تایید با این مشخصات پیدا نشد."
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <GuardExitBillsTable
                  actionLabel={actionLabel}
                  rows={pageRows}
                  onView={setSelected}
                />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((row) => (
                  <GuardExitBillCard
                    key={row.id}
                    actionLabel={actionLabel}
                    row={row}
                    onView={setSelected}
                  />
                ))}

                {feed.hasMore && (
                  <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
                )}
              </div>
            </>
          )}

          {list.rows.length > 0 && (
            <div className="hidden px-2 lg:block">
              <SimplePagination {...pager} />
            </div>
          )}
        </div>
      </section>

      <ExitBillDetailDialog
        actionLabel={actionLabel}
        actionTone="accept"
        guard
        isActionPending={action.isPending}
        row={selected}
        onAction={selected ? handleAction : undefined}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelected(null);
        }}
      />
    </div>
  );
}