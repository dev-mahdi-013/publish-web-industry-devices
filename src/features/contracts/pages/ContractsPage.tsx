import { useState } from "react";
import { Spinner } from "@heroui/react";
import { useNavigate } from "react-router";
import { getErrorMessage } from "@/lib/http";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useExportDownload } from "@/shared/hooks/useExportDownload";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { ListToolbar } from "@/shared/components/ListToolbar";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { ContractCard } from "../components/ContractCard";
import { ContractsTable } from "../components/ContractsTable";
import { type Contract } from "../data";
import { useContracts } from "../hooks/useContracts";
import { exportLands, type LandSort } from "../api/contracts.api";

const contractFilterOptions = [
  { id: "all", label: "همه" },
  { id: "debtor", label: "بدهکار" },
  { id: "limited", label: "دارای محدودیت دسترسی" },
  { id: "unlimited", label: "بدون محدودیت دسترسی" },
];

const contractSortOptions = [
  { id: "1", label: "موجودی کیف پول: زیاد به کم" },
  { id: "2", label: "موجودی کیف پول: کم به زیاد" },
  { id: "3", label: "زمان بدهکاری: زیاد به کم" },
  { id: "4", label: "زمان بدهکاری: کم به زیاد" },
  { id: "5", label: "کد تفصیلی: زیاد به کم" },
  { id: "6", label: "کد تفصیلی: کم به زیاد" },
  { id: "7", label: "متراژ: زیاد به کم" },
  { id: "8", label: "متراژ: کم به زیاد" },
];

export function ContractsPage() {
  const navigate = useNavigate();
  const isFinancial = useIsFinancialAgent();
  const exportFile = useExportDownload();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("");
  // The page lives in the URL, so coming back from a contract opens the same page of the list.
  const [page, setPage] = useUrlPage();

  // The search runs on the server, so typing waits for a short pause before the request.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  // An emptied search applies at once instead of lingering on the previous text.
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const list = useContracts(debouncedQuery, {
    isDebtor: isFinancial && filter === "debtor",
    sort: isFinancial && sort ? (Number(sort) as LandSort) : undefined,
  });
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageItems = pageRowsOf(list, page);
  const now = Date.now();
  const matchesFilter = (contract: Contract) => {
    if (filter === "debtor") return contract.balance !== null && contract.balance < 0;
    if (filter === "limited") return Boolean(contract.limitEndsAt && contract.limitEndsAt > now);
    if (filter === "unlimited") return !contract.limitEndsAt || contract.limitEndsAt <= now;
    return true;
  };
  const visiblePageItems = isFinancial ? pageItems.filter(matchesFilter) : pageItems;
  const visibleFeedItems = isFinancial ? list.rows.filter(matchesFilter) : list.rows;

  const openContract = (contract: Contract) => navigate(`/financial/${contract.code}`);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-body font-bold text-(--dash-ink)">لیست قراردادها</h1>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
            {isFinancial && (
              <ListToolbar
                filter={filter}
                filterOptions={contractFilterOptions}
                sort={sort}
                sortOptions={contractSortOptions}
                isDownloading={exportFile.isDownloading}
                onDownload={() => {
                  void exportFile.download(
                    () =>
                      exportLands({
                        searchKeyword: debouncedQuery,
                        isDebtor: filter === "debtor",
                        sort: sort ? (Number(sort) as LandSort) : undefined,
                      }),
                    "lands_export.xlsx",
                  );
                }}
                onFilterChange={(next) => {
                  setFilter(next);
                  setPage(1);
                }}
                onSortChange={(next) => {
                  setSort(next);
                  setPage(1);
                }}
              />
            )}
            <SearchField
              className={
                isFinancial
                  ? "w-full sm:w-[240px] 2xl:w-[300px]"
                  : "w-full sm:w-[300px] 2xl:w-[340px]"
              }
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
              در حال دریافت قراردادها...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت قراردادها انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              قراردادی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <ContractsTable contracts={visiblePageItems} onOpen={openContract} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {visibleFeedItems.map((contract, index) => (
                  <ContractCard
                    key={`${contract.code}-${index}`}
                    contract={contract}
                    onOpen={() => openContract(contract)}
                  />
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
    </div>
  );
}
