import { Button, Spinner } from "@heroui/react";
import { useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import { billStatusOptions, type BillStatusFilter } from "../data";
import type { TechnicalWasteRow } from "../api/technical-waste.api";
import { TechnicalWasteAddDialog } from "../components/TechnicalWasteAddDialog";
import { TechnicalWasteEditDialog } from "../components/TechnicalWasteEditDialog";
import { TechnicalWasteCard, TechnicalWasteTable } from "../components/TechnicalWasteTable";
import { useTechnicalWasteBills } from "../hooks/useTechnicalWaste";

export function TechnicalWastePage() {
  const [status, setStatus] = useState<BillStatusFilter>("notApproved");
  const [query, setQuery] = useState("");
  const [page, setPage] = useUrlPage();
  const [viewRow, setViewRow] = useState<TechnicalWasteRow | null>(null);
  const [isNewOpen, setNewOpen] = useState(false);

  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const list = useTechnicalWasteBills(status, debouncedQuery);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  const pageItems = pageRowsOf(list, page);

  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex justify-end">
        <Button className="h-10 bg-(--dash-action)" onPress={() => setNewOpen(true)}>
          افزودن زباله و نخاله
        </Button>
      </div>

      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <h1 className="flex items-center gap-2 text-body font-medium text-(--dash-ink)">
            <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
            لیست زباله و نخاله
          </h1>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SegmentedTabs
              className="sm:w-[220px]"
              items={billStatusOptions}
              value={status}
              onChange={(next) => {
                setStatus(next);
                setPage(1);
              }}
            />
            <SearchField
              className="w-full sm:w-[240px]"
              isCompactText
              isSoft
              placeholder="جست و جو"
              value={query}
              onChange={(value) => {
                setQuery(value);
                setPage(1);
              }}
            />
          </div>
        </header>

        <div className="mt-4">
          {list.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت زباله و نخاله...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت زباله و نخاله انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              موردی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
            <div className="hidden lg:block">
              <TechnicalWasteTable
                isLoading={list.isLoading}
                pager={
                  <div className="hidden px-2 pt-4 lg:block">
                    <SimplePagination {...pager} />
                  </div>
                }
                rows={pageItems}
                onView={setViewRow}
              />
            </div>

            <div className="flex flex-col gap-3 lg:hidden">
              {list.rows.map((row) => (
                <TechnicalWasteCard key={row.id} row={row} onView={setViewRow} />
              ))}

              {feed.hasMore && (
                <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
              )}
            </div>
            </>
          )}
        </div>
      </section>

      <TechnicalWasteAddDialog
        isOpen={isNewOpen}
        onOpenChange={(open) => {
          if (!open) setNewOpen(false);
        }}
      />

      <TechnicalWasteEditDialog
        editing={viewRow}
        onOpenChange={(open) => {
          if (!open) setViewRow(null);
        }}
      />
    </div>
  );
}
