import { useState } from "react";
import { Button, Spinner } from "@heroui/react";
import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import { getErrorMessage } from "@/lib/http";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import { pageRowsOf, useServerFeed, useServerPager } from "@/shared/hooks/useServerPagination";
import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { appRoleOf } from "@/shared/profile/roles";
import { SafetyAgentDetailDialog } from "../components/SafetyAgentDetailDialog";
import { SafetyStatusCard, SafetyStatusTable } from "../components/SafetyStatusTable";
import { type SafetyRow } from "../data";
import { useSafetyStatus } from "../hooks/useSafetyStatus";

export function SafetyAgentUnitsPage() {
  const { role } = useActiveRole();
  const isSafetyAgent = appRoleOf(role) === "safety-agent";
  const [query, setQuery] = useState("");
  const [page, setPage] = useUrlPage();
  const [selected, setSelected] = useState<SafetyRow | null>(null);
  const [isAddMode, setAddMode] = useState(false);
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const list = useSafetyStatus(debouncedQuery, "safety");
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  const pageRows = pageRowsOf(list, page);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h1 className="flex items-center gap-2 text-body font-medium text-(--dash-ink)">
              <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
              لیست شرکت‌ها
            </h1>

            <div className="flex items-center gap-2">
              <SearchField
                className="w-full sm:w-[300px] 2xl:w-[340px]"
                isCompactText
                isSoft
                placeholder="جست و جو"
                value={query}
                onChange={(value) => {
                  setQuery(value);
                  setPage(1);
                }}
              />
              {!isSafetyAgent && (
                <Button
                  className="h-9 gap-2 self-end"
                  size="sm"
                  onPress={() => {
                    const firstRow = pageRows[0] ?? list.rows[0] ?? null;
                    if (!firstRow) return;
                    setAddMode(true);
                    setSelected(firstRow);
                  }}
                >
                  <AddCircleIcon className="size-5" />
                  افزودن
                </Button>
              )}
            </div>
          </div>

          {list.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت وضعیت ایمنی...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-white px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت وضعیت ایمنی انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-white px-4 py-10 text-center text-label text-(--dash-muted)">
              موردی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <SafetyStatusTable
                  rows={pageRows}
                  onView={(row) => {
                    setAddMode(false);
                    setSelected(row);
                  }}
                />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((row) => (
                  <SafetyStatusCard
                    key={row.id}
                    row={row}
                    onView={(r) => {
                      setAddMode(false);
                      setSelected(r);
                    }}
                  />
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

      <SafetyAgentDetailDialog
        forceNew={isAddMode}
        row={selected}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setSelected(null);
            setAddMode(false);
          }
        }}
      />
    </div>
  );
}
