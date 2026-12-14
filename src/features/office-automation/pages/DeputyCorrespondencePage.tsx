import sortIconUrl from "@/assets/images/icons/sort.svg";
import statusIconUrl from "@/assets/images/icons/status.svg";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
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

// Kept outside the component so the filters survive opening a letter and coming back.
const filterStore: Record<string, unknown> = {};

function usePersistentFilter<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => (filterStore[key] as T | undefined) ?? initial);
  const set = (next: T) => {
    filterStore[key] = next;
    setValue(next);
  };
  return [value, set] as const;
}

/**
 * «مکاتبات اداری» of the sidebar: a copy of the office automation list with its own route.
 * The detail and compose pages are shared, and read this route to return to this list.
 */
export function DeputyCorrespondencePage() {
  // The tab and the page live in the URL: opening a letter and pressing Back returns to both.
  // `readType=1` is the default tab: the drafts tab.
  // The deputy page only shows the draft and internal tabs.
  const deputyTabs = letterTabs.filter((item) => item.id === "draft" || item.id === "internal");
  const [tab, setTab] = useUrlTab("tab", deputyTabs, "draft");
  // Keys are namespaced, so this list keeps its own filters apart from the office automation list.
  const [query, setQuery] = usePersistentFilter("deputy:query", "");
  const [sort, setSort] = usePersistentFilter<string>("deputy:sort", "all");
  // The draft tab is the default (`readType=1`), so its status box starts on «پیش‌نویس».
  const [status, setStatus] = usePersistentFilter<LetterStatus | "all">("deputy:status", "all");
  const [priority, setPriority] = usePersistentFilter<LetterPriority | "all">(
    "deputy:priority",
    "all",
  );
  const [page, setPage] = useUrlPage();
  const navigate = useNavigate();
  const { search } = useLocation();
  // «نامه جدید» and a draft edit open the compose page, not a modal.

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
    // The first read asks for the page of the URL, not always the first one.
    startPage: page,
  });
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);
  // «همه» is the first choice of both lists: picking it drops the filter that was set.
  const statusOptions = [
    { id: "all", label: "همه" },
    ...(tab === "draft" ? [{ id: "draft", label: letterStatusStyles.draft.label }] : []),
    ...letterStatusFilterOptions,
  ];
  const priorityOptions = [{ id: "all", label: "همه" }, ...letterPriorityFilterOptions];
  const sortOptions = [{ id: "all", label: "همه" }, ...letterSortOptions];

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageRows = pageRowsOf(list, page);

  // The draft tab has no filters, so entering it clears every filter that was set.
  const changeTab = (id: typeof tab) => {
    setTab(id);
    if (id === "draft") {
      setSort("all");
      setStatus("all");
      setPriority("all");
      // `setTab` already drops `?page`; a second URL write here would overwrite that change.
    }
  };

  const openLetter = (row: OfficeLetter) => {
    if (tab === "draft") {
      // The list query stays in the URL, so the address shows the page of the list the form returns to.
      navigate({ pathname: "/deputy-correspondence/new", search }, { state: { letter: row, listSearch: search } });
      return;
    }
    // The list query (`?tab=…&page=…`) goes with the row, so the back button returns to it.
    navigate(`/deputy-correspondence/${row.apiId ?? row.id}`, { state: { letter: row, listSearch: search } });
  };

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* The add button sits above the table panel, as in the design. */}
      <div className="flex justify-end">
        <Button
          className="h-9 gap-1.5 rounded-full bg-(--dash-action) px-4 text-xs text-white"
          onPress={() =>
            navigate(
              { pathname: "/deputy-correspondence/new", search },
              { state: { listSearch: search } },
            )
          }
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
              items={deputyTabs}
              value={tab}
              // The tab change already drops `?page` from the URL.
              onChange={changeTab}
            />

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              {/* The filters stay on one line; with more of them the row scrolls sideways instead of wrapping. */}
              <div className="scrollbar-none flex items-center gap-2 overflow-x-auto">
                <StatusFilterMenu
                  icon={<img alt="" aria-hidden className="size-4" src={sortIconUrl} />}
                  isDisabled={tab === "draft"}
                  label="مرتب سازی"
                  options={sortOptions}
                  value={sort}
                  onChange={(id) => {
                    setSort(id);
                    setPage(1);
                  }}
                />
                <StatusFilterMenu
                  icon={<img alt="" aria-hidden className="size-4" src={statusIconUrl} />}
                  isDisabled={tab === "draft"}
                  label="وضعیت"
                  options={statusOptions}
                  value={status}
                  onChange={(id) => {
                    setStatus(id as LetterStatus | "all");
                    setPage(1);
                  }}
                />
                <StatusFilterMenu
                  isDisabled={tab === "draft"}
                  label="اولویت"
                  options={priorityOptions}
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

    </div>
  );
}
