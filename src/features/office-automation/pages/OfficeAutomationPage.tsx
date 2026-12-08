import sortIconUrl from "@/assets/images/icons/sort.svg";
import statusIconUrl from "@/assets/images/icons/status.svg";
import { useState } from "react";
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
import { useUrlPage, useUrlTab } from "@/shared/hooks/useUrlState";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { ComposeLetterDialog } from "../components/ComposeLetterDialog";
import { LetterCard, LettersTable } from "../components/LettersTable";
import {
  letterPriorityFilterOptions,
  letterSortOptions,
  letterStatusFilterOptions,
  letterStatusStyles,
  letterTabs,
  type LetterPriority,
  type LetterStatus,
  type OfficeLetter,
} from "../data";
import { useOfficeLetters } from "../hooks/useOfficeLetters";

/** «مکاتبات اداری»: the letters received by the industrial town and the internal ones. */
export function OfficeAutomationPage() {
  // The tab and the page live in the URL: opening a letter and pressing Back returns to both.
  // `readType=1` is the default tab: the drafts tab.
  const [tab, setTab] = useUrlTab("tab", letterTabs, "draft");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<string>("newest");
  // The draft tab is the default (`readType=1`), so its status box starts on «پیش‌نویس».
  const [status, setStatus] = useState<LetterStatus | "all">("all");
  const [priority, setPriority] = useState<LetterPriority | "all">("all");
  const [page, setPage] = useUrlPage();
  const navigate = useNavigate();
  const [isComposeOpen, setComposeOpen] = useState(false);
  const [editingLetter, setEditingLetter] = useState<OfficeLetter | null>(null);

  // The search goes to the server after a short pause, so typing does not send a request per key.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;
  const list = useOfficeLetters({
    tab,
    search: debouncedQuery,
    status,
    priority,
    sort,
  });
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  const statusOptions =
    tab === "draft"
      ? [{ id: "draft", label: letterStatusStyles.draft.label }, ...letterStatusFilterOptions]
      : letterStatusFilterOptions;

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageRows = pageRowsOf(list, page);

  const openLetter = (row: OfficeLetter) => {
    if (tab === "draft") {
      setEditingLetter(row);
      setComposeOpen(true);
      return;
    }
    navigate(`/office-automation/${row.apiId ?? row.id}`, { state: { letter: row } });
  };

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* The add button sits above the table panel, as in the design. */}
      <div className="flex justify-end">
        <Button
          className="h-9 gap-1.5 rounded-full bg-(--dash-action) px-4 text-xs text-white"
          onPress={() => {
            setEditingLetter(null);
            setComposeOpen(true);
          }}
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
              // The tab change already drops `?page` from the URL.
              onChange={setTab}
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

          {list.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت نامه‌ها...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت نامه‌ها انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              نامه‌ای با این مشخصات پیدا نشد.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <LettersTable rows={pageRows} onOpen={openLetter} />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((row) => (
                  <LetterCard key={row.id} row={row} onOpen={() => openLetter(row)} />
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

      <ComposeLetterDialog
        isOpen={isComposeOpen}
        letter={editingLetter}
        onOpenChange={(open) => {
          setComposeOpen(open);
          if (!open) setEditingLetter(null);
        }}
      />

    </div>
  );
}
