import { useState } from "react";
import { Spinner } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import type { TechnicalLandRow } from "../api/technical-lands.api";
import { TechnicalLandDetailDialog } from "../components/TechnicalLandDetailDialog";
import { BranchSizeChip, TechnicalLandsTable, ViewLandButton } from "../components/TechnicalLandsTable";
import { useTechnicalLands } from "../hooks/useTechnicalLands";

function LandField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-caption text-(--dash-muted)">{label}</span>
      <span className="min-w-0 truncate text-label text-foreground">{value}</span>
    </div>
  );
}

function TechnicalLandCard({
  land,
  onView,
}: {
  land: TechnicalLandRow;
  onView: (land: TechnicalLandRow) => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <LandField label="کد تفصیلی" value={land.code} />
        <LandField label="سایز" value={land.meterage} />
        <LandField label="مالک" value={land.owner} />
        <div className="flex items-start justify-between gap-3">
          <span className="shrink-0 text-caption text-(--dash-muted)">سایزهای انشعاب</span>
          <span className="flex flex-wrap items-center justify-end gap-1.5">
            {land.branches.length === 0 ? (
              <span className="text-label text-foreground">——</span>
            ) : (
              land.branches.map((branch) => (
                <BranchSizeChip key={branch.id} size={branch.size} usage={branch.usage} />
              ))
            )}
          </span>
        </div>
      </div>

      <ViewLandButton onClick={() => onView(land)} />
    </article>
  );
}

export function TechnicalIndustrialUnitsPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useUrlPage();
  const [selected, setSelected] = useState<TechnicalLandRow | null>(null);
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const list = useTechnicalLands(debouncedQuery);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  const pageItems = pageRowsOf(list, page);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="flex items-center gap-2 text-body font-medium text-(--dash-ink)">
            <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
            لیست واحدهای صنعتی
          </h1>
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
        </header>

        <div className="mt-4">
          {list.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت واحدها...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت واحدهای صنعتی انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              موردی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <TechnicalLandsTable lands={pageItems} onView={setSelected} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((land) => (
                  <TechnicalLandCard key={land.id} land={land} onView={setSelected} />
                ))}

                {feed.hasMore && (
                  <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
                )}
              </div>
            </>
          )}

          <div className="mt-4 hidden px-2 lg:block">
            <SimplePagination {...pager} />
          </div>
        </div>
      </section>

      <TechnicalLandDetailDialog
        land={selected}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelected(null);
        }}
      />
    </div>
  );
}
