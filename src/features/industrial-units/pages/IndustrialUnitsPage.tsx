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
import { IndustrialUnitDetailDialog } from "../components/IndustrialUnitDetailDialog";
import { IndustrialUnitCard, IndustrialUnitsTable } from "../components/IndustrialUnitsTable";
import { type IndustrialUnitRow } from "../data";
import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { SafetyAgentUnitsPage } from "@/features/safety-status/pages/SafetyAgentUnitsPage";
import { TechnicalIndustrialUnitsPage } from "@/features/dashboard/pages/TechnicalIndustrialUnitsPage";
import { appRoleOf } from "@/shared/profile/roles";
import { useIndustrialUnits } from "../hooks/useIndustrialUnits";

/** The safety agent gets the safety list (a copy of «وضعیت ایمنی») on its own design. */
export function IndustrialUnitsPage() {
  const { role } = useActiveRole();
  const appRole = appRoleOf(role);
  if (appRole === "safety-agent") return <SafetyAgentUnitsPage />;
  if (appRole === "technical-manager" || appRole === "technical-agent") {
    return <TechnicalIndustrialUnitsPage />;
  }
  return <IndustrialUnitsDefaultPage />;
}

/** Industrial units: every company of the industrial town with its units. */
function IndustrialUnitsDefaultPage() {
  const [query, setQuery] = useState("");
  // The page lives in the URL, so the browser's back button restores it.
  const [page, setPage] = useUrlPage();
  const [selected, setSelected] = useState<IndustrialUnitRow | null>(null);
  // The search goes to the server after a short pause, so typing does not send a request per key.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const list = useIndustrialUnits(debouncedQuery);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageRows = pageRowsOf(list, page);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h1 className="flex items-center gap-2 text-body font-medium text-(--dash-ink)">
              <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
              واحدهای صنعتی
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
          </div>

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
                <IndustrialUnitsTable rows={pageRows} onView={setSelected} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((row) => (
                  <IndustrialUnitCard key={row.id} row={row} onView={setSelected} />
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

      <IndustrialUnitDetailDialog
        row={selected}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelected(null);
        }}
      />
    </div>
  );
}
