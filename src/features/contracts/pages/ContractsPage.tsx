import { useEffect, useMemo, useRef, useState } from "react";
import { Spinner } from "@heroui/react";
import { useNavigate } from "react-router";
import { getErrorMessage } from "@/lib/http";
import { SearchField } from "@/shared/components/SearchField";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { ContractCard } from "../components/ContractCard";
import { ContractsTable } from "../components/ContractsTable";
import { CONTRACT_PAGE_SIZE, type Contract } from "../data";
import { useContracts } from "../hooks/useContracts";

export function ContractsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  /** How many rows the stacked mobile feed has revealed so far. */
  const [mobileCount, setMobileCount] = useState(CONTRACT_PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { rows, isLoading, isError, error } = useContracts();

  const filtered = useMemo(() => {
    const term = query.trim();
    if (!term) return rows;
    return rows.filter(
      (contract) => contract.code.includes(term) || contract.owner.includes(term),
    );
  }, [rows, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / CONTRACT_PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * CONTRACT_PAGE_SIZE, page * CONTRACT_PAGE_SIZE);
  const mobileItems = filtered.slice(0, mobileCount);
  const hasMoreOnMobile = mobileCount < filtered.length;

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Mobile uses an endless feed instead of the pager: each time the list end comes into view,
  // another page of contracts is appended.
  useEffect(() => {
    if (!hasMoreOnMobile) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMobileCount((count) => Math.min(count + CONTRACT_PAGE_SIZE, filtered.length));
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMoreOnMobile, filtered.length, mobileCount]);

  const openContract = (contract: Contract) => navigate(`/financial/${contract.code}`);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-body font-bold text-(--dash-ink)">لیست قراردادها</h1>
          <SearchField
            className="w-full lg:max-w-[520px]"
            value={query}
            onChange={(value) => {
              setQuery(value);
              setPage(1);
              setMobileCount(CONTRACT_PAGE_SIZE);
            }}
          />
        </header>

        <div className="mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت قراردادها...
            </div>
          ) : isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(error, "دریافت قراردادها انجام نشد")}
            </p>
          ) : filtered.length === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              قراردادی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <ContractsTable contracts={pageItems} onOpen={openContract} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {mobileItems.map((contract, index) => (
                  <ContractCard
                    key={`${contract.code}-${index}`}
                    contract={contract}
                    onOpen={() => openContract(contract)}
                  />
                ))}

                <div aria-hidden className="h-1" ref={sentinelRef} />
              </div>
            </>
          )}

          <div className="mt-4 hidden px-2 lg:block">
            <SimplePagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      </section>

    </div>
  );
}
