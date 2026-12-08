import { useState } from "react";
import { Spinner } from "@heroui/react";
import { useNavigate } from "react-router";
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
import { ContractCard } from "../components/ContractCard";
import { ContractsTable } from "../components/ContractsTable";
import { type Contract } from "../data";
import { useContracts } from "../hooks/useContracts";

export function ContractsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  // The page lives in the URL, so coming back from a contract opens the same page of the list.
  const [page, setPage] = useUrlPage();

  // The search runs on the server, so typing waits for a short pause before the request.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  // An emptied search applies at once instead of lingering on the previous text.
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;

  const list = useContracts(debouncedQuery);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageItems = pageRowsOf(list, page);

  const openContract = (contract: Contract) => navigate(`/financial/${contract.code}`);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-body font-bold text-(--dash-ink)">لیست قراردادها</h1>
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
                <ContractsTable contracts={pageItems} onOpen={openContract} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((contract, index) => (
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
