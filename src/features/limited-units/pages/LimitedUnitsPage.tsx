import { useState } from "react";
import { Spinner } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { SearchField } from "@/shared/components/SearchField";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useUrlPage } from "@/shared/hooks/useUrlState";
import { LimitedUnitCard, LimitedUnitsTable } from "../components/LimitedUnitsTable";
import { LIMITED_UNITS_PAGE_SIZE } from "../data";
import { useLimitedUnits } from "../hooks/useLimitedUnits";

export function LimitedUnitsPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useUrlPage();
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;
  const list = useLimitedUnits(debouncedQuery);
  const rows = list.data ?? [];

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / LIMITED_UNITS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * LIMITED_UNITS_PAGE_SIZE;
  const pageRows = rows.slice(start, start + LIMITED_UNITS_PAGE_SIZE);
  const from = total === 0 ? 0 : start + 1;
  const to = Math.min(start + LIMITED_UNITS_PAGE_SIZE, total);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="flex items-center gap-2 text-body font-medium text-(--dash-ink)">
            <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
            لیست واحدهای محدودشده
          </h1>

          <SearchField
            className="w-full sm:w-[300px] 2xl:w-[340px]"
            isCompactText
            isSoft
            placeholder="جستجو..."
            value={query}
            onChange={(value) => {
              setQuery(value);
              setPage(1);
            }}
          />
        </header>

        <div className="mt-4">
          {list.isPending ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت واحدها...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت واحدهای محدودشده انجام نشد")}
            </p>
          ) : total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              موردی با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <LimitedUnitsTable rows={pageRows} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {pageRows.map((row) => (
                  <LimitedUnitCard key={row.id} row={row} />
                ))}
              </div>
            </>
          )}

          {!list.isPending && !list.isError && (
            <div className="mt-4 px-2">
              <SimplePagination
                page={safePage}
                summary={`مشاهده ${from} تا ${to} از ${total}`}
                totalPages={totalPages}
                onPageChange={(next) => setPage(Math.min(next, totalPages))}
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
