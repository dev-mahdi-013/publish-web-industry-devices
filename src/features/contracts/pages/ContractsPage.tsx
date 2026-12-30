import { useState } from "react";
import { Spinner } from "@heroui/react";
import { useNavigate } from "react-router";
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
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { ContractCard } from "../components/ContractCard";
import { ContractsTable } from "../components/ContractsTable";
import { type Contract } from "../data";
import { useContracts } from "../hooks/useContracts";
import { exportLands, type LandSort } from "../api/contracts.api";

const contractFilterFields: readonly TableFilterField[] = [
  {
    id: "debtor",
    label: "واحد بدهکار",
    options: [
      { id: "debtor", label: "است" },
      { id: "notDebtor", label: "نیست" },
    ],
  },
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

function sortContracts(rows: Contract[], sort: string) {
  if (!sort) return rows;
  const direction = sort === "2" || sort === "4" || sort === "6" || sort === "8" ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (sort === "1" || sort === "2") return ((a.balance ?? 0) - (b.balance ?? 0)) * direction;
    if (sort === "3" || sort === "4") return ((a.debtSince ?? 0) - (b.debtSince ?? 0)) * direction;
    if (sort === "5" || sort === "6") return a.code.localeCompare(b.code) * direction;
    if (sort === "7" || sort === "8") return (a.area - b.area) * direction;
    return 0;
  });
}

export function ContractsPage() {
  const navigate = useNavigate();
  const isFinancial = useIsFinancialAgent();
  const exportFile = useExportDownload();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({ debtor: "" });
  const [sort, setSort] = useState("");
  // The page lives in the URL, so coming back from a contract opens the same page of the list.
  const [page, setPage] = useUrlPage();

  // The search runs on the server, so typing waits for a short pause before the request.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  // An emptied search applies at once instead of lingering on the previous text.
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const debtorFilter = filters.debtor ?? "";
  const list = useContracts(debouncedQuery, {
    isDebtor:
      isFinancial && debtorFilter !== "" ? debtorFilter === "debtor" : undefined,
    sort: isFinancial && sort ? (Number(sort) as LandSort) : undefined,
  });
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageItems = pageRowsOf(list, page);
  const matchesFilter = (contract: Contract) => {
    if (debtorFilter === "") return true;
    const isDebtorContract = contract.balance !== null && contract.balance < 0;
    return debtorFilter === "debtor" ? isDebtorContract : !isDebtorContract;
  };
  const visiblePageItems = isFinancial
    ? pageItems.filter(matchesFilter)
    : sortContracts(pageItems.filter(matchesFilter), sort);
  const visibleFeedItems = isFinancial
    ? list.rows.filter(matchesFilter)
    : sortContracts(list.rows.filter(matchesFilter), sort);

  const openContract = (contract: Contract) => navigate(`/financial/${contract.code}`);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <h1 className="text-body font-bold text-(--dash-ink)">لیست قراردادها</h1>
          <ListControls
            isDownloading={exportFile.isDownloading}
            query={query}
            sort={sort}
            sortOptions={contractSortOptions}
            filterFields={contractFilterFields}
            filterValues={filters}
            onApplyFilters={(next) => {
              setFilters(next);
              setPage(1);
            }}
            onClearFilters={() => {
              setFilters({ debtor: "" });
              setPage(1);
            }}
            onDownload={() => {
              void exportFile.download(
                () =>
                  exportLands(
                    {
                      searchKeyword: debouncedQuery,
                      isDebtor:
                        debtorFilter === ""
                          ? undefined
                          : debtorFilter === "debtor",
                      sort: sort ? (Number(sort) as LandSort) : undefined,
                    },
                    isFinancial,
                  ),
                "lands_export.xlsx",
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
