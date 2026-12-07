import sortIconUrl from "@/assets/images/icons/sort.svg";
import statusIconUrl from "@/assets/images/icons/status.svg";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Button, Spinner } from "@heroui/react";
import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import { getErrorMessage } from "@/lib/http";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusFilterMenu } from "@/shared/components/StatusFilterMenu";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useMobileFeed } from "@/shared/hooks/useMobileFeed";
import { ComposeLetterDialog } from "../components/ComposeLetterDialog";
import { LetterCard, LettersTable } from "../components/LettersTable";
import {
  LETTER_PAGE_SIZE,
  letterPriorityFilterOptions,
  letterSortOptions,
  letterStatusFilterOptions,
  letterStatusStyles,
  letterTabs,
  type LetterPriority,
  type LetterStatus,
  type LetterTabId,
  type OfficeLetter,
} from "../data";
import { useOfficeLetters } from "../hooks/useOfficeLetters";

/** «مکاتبات اداری»: the letters received by the industrial town and the internal ones. */
export function OfficeAutomationPage() {
  // `readType=1` is the default tab: the drafts tab.
  const [tab, setTab] = useState<LetterTabId>("draft");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<string>("newest");
  // The draft tab is the default (`readType=1`), so its status box starts on «پیش‌نویس».
  const [status, setStatus] = useState<LetterStatus | "all">("all");
  const [priority, setPriority] = useState<LetterPriority | "all">("all");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const [isComposeOpen, setComposeOpen] = useState(false);

  // The search goes to the server after a short pause, so typing does not send a request per key.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;
  const { rows, isLoading, isError, error } = useOfficeLetters({
    tab,
    search: debouncedQuery,
    status,
    priority,
    sort,
  });
  const statusOptions =
    tab === "draft"
      ? [{ id: "draft", label: letterStatusStyles.draft.label }, ...letterStatusFilterOptions]
      : letterStatusFilterOptions;

  // The list comes from the server; the priority filter is also applied to the loaded rows.
  const filtered = useMemo(() => {
    // The server filter is not always applied to every tab, so rows are filtered here as well.
    return rows.filter((row) => priority === "all" || row.priority === priority);
  }, [rows, priority]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LETTER_PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * LETTER_PAGE_SIZE, page * LETTER_PAGE_SIZE);

  // Mobile scrolls through cards instead of paging, like the other lists.
  const { count, hasMore, isLoadingMore, sentinelRef } = useMobileFeed(
    filtered.length,
    LETTER_PAGE_SIZE,
    `${debouncedQuery}-${tab}-${status}-${priority}-${sort}`,
  );
  const mobileRows = filtered.slice(0, count);

  const openLetter = (row: OfficeLetter) =>
    navigate(`/office-automation/${row.apiId ?? row.id}`, { state: { letter: row } });

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* The add button sits above the table panel, as in the design. */}
      <div className="flex justify-end">
        <Button
          className="h-9 gap-1.5 rounded-full bg-(--dash-action) px-4 text-xs text-white"
          onPress={() => setComposeOpen(true)}
        >
          <AddCircleIcon className="size-4" />
          افزودن نامه
        </Button>
      </div>

      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          {/* Title and tabs share a row, and the filters only join them from 2xl on; below that
              they get their own line so the tabs are never overlapped. */}
          <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:gap-4">
            <h1 className="flex items-center gap-2 whitespace-nowrap text-body font-medium text-(--dash-ink)">
              <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
              مکاتبات اداری
            </h1>

            <SegmentedTabs
              className="2xl:flex-1"
              items={letterTabs}
              value={tab}
              onChange={(next) => {
                setTab(next);
                setPage(1);
              }}
            />

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              {/* The filters stay on one line; with more of them the row scrolls sideways instead of wrapping. */}
              <div className="scrollbar-none flex items-center gap-2 overflow-x-auto">
                <StatusFilterMenu
                  icon={<img alt="" aria-hidden className="size-4" src={sortIconUrl} />}
                  label="مرتب سازی"
                  options={letterSortOptions}
                  value={sort}
                  onChange={(id) => {
                    setSort(id);
                    setPage(1);
                  }}
                />
                <StatusFilterMenu
                  icon={<img alt="" aria-hidden className="size-4" src={statusIconUrl} />}
                  label="وضعیت"
                  options={statusOptions}
                  value={status}
                  onChange={(id) => {
                    setStatus(id as LetterStatus | "all");
                    setPage(1);
                  }}
                />
                <StatusFilterMenu
                  label="اولویت"
                  options={letterPriorityFilterOptions}
                  value={priority}
                  onChange={(id) => {
                    setPriority(id as LetterPriority | "all");
                    setPage(1);
                  }}
                />
              </div>

              <SearchField
                className="w-full sm:ms-auto sm:w-[240px] 2xl:ms-0"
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
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت نامه‌ها...
            </div>
          ) : isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(error, "دریافت نامه‌ها انجام نشد")}
            </p>
          ) : pageRows.length === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              نامه‌ای با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <LettersTable rows={pageRows} onOpen={openLetter} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {mobileRows.map((row) => (
                  <LetterCard key={row.id} row={row} onOpen={() => openLetter(row)} />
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

      <ComposeLetterDialog
        isOpen={isComposeOpen}
        onOpenChange={setComposeOpen}
      />

    </div>
  );
}
