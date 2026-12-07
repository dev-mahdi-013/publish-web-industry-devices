import { useEffect, useState } from "react";
import { Spinner } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useMobileFeed } from "@/shared/hooks/useMobileFeed";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { ExitBillDetailDialog } from "../components/ExitBillDetailDialog";
import { ExitBillCard, ExitBillsTable } from "../components/ExitBillsTable";
import { EXIT_BILL_PAGE_SIZE, type ExitBillRow } from "../data";
import { useExitBills } from "../hooks/useExitBills";

/** «لیست قبض های خروج»: the exit bills recorded for the companies of the town. */
export function ExitBillPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ExitBillRow | null>(null);

  const debouncedQuery = useDebouncedValue(query.trim());
  const { rows, isLoading, isError, error } = useExitBills(debouncedQuery);

  // The search runs on the server, so the rows are already the matching ones.
  const filtered = rows;

  const totalPages = Math.max(1, Math.ceil(filtered.length / EXIT_BILL_PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * EXIT_BILL_PAGE_SIZE, page * EXIT_BILL_PAGE_SIZE);

  // Mobile scrolls through cards instead of paging, like the fee and contract lists.
  const { count, hasMore, isLoadingMore, sentinelRef } = useMobileFeed(
    filtered.length,
    EXIT_BILL_PAGE_SIZE,
    debouncedQuery,
  );
  const mobileRows = filtered.slice(0, count);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h1 className="text-body font-medium text-(--dash-ink)">لیست قبض های خروج</h1>

            <SearchField
              className="w-full lg:w-[260px]"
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

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت قبض های خروج...
            </div>
          ) : isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(error, "دریافت قبض های خروج انجام نشد")}
            </p>
          ) : pageRows.length === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              قبض خروجی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <ExitBillsTable rows={pageRows} onView={setSelected} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {mobileRows.map((row) => (
                  <ExitBillCard key={row.id} row={row} onView={setSelected} />
                ))}

                {hasMore && <FeedLoader sentinelRef={sentinelRef} isLoading={isLoadingMore} />}
              </div>
            </>
          )}

          <div className="hidden px-2 lg:block">
            <SimplePagination page={page} totalPages={totalPages} onPageChange={setPage} />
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
