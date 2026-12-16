import { useInfiniteQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { Paginated } from "@/shared/types/api";

/**
 * A list the service pages itself: every page is a request of its own (`?page=`), and the pager of
 * the table shows `meta.total_pages` instead of slicing a fully loaded list.
 *
 * `startPage` is the page the list opens on. A list opened from an address (`?page=3`) or coming
 * back from a letter page reads that page first, then fills the earlier ones in the background so
 * «قبلی» has rows too.
 */
export type ServerListOptions = {
  staleTime?: number;
  refetchOnMount?: boolean | "always";
  refetchOnWindowFocus?: boolean;
  refetchOnReconnect?: boolean;
};

export function useServerList<T>(
  queryKey: readonly unknown[],
  fetchPage: (page: number) => Promise<Paginated<T>>,
  enabled = true,
  startPage = 1,
  options: ServerListOptions = {},
) {
  const queryClient = useQueryClient();
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: startPage,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled,
    // The rows are read again on every mount and every return to the tab, never from an old copy,
    // unless the caller keeps the cached copy.
    staleTime: options.staleTime ?? 0,
    refetchOnMount: options.refetchOnMount ?? "always",
    refetchOnWindowFocus: options.refetchOnWindowFocus ?? true,
    refetchOnReconnect: options.refetchOnReconnect ?? true,
  });

  // Kept in ascending order, so the first page is the lowest one and the last is the highest.
  const pages = [...(query.data?.pages ?? [])].sort((a, b) => a.page - b.page);
  const lastPage = pages[pages.length - 1];
  const firstLoadedPage = pages[0]?.page ?? startPage;

  // Tracks which earlier page is being read, so the loop does not run twice for the same one.
  const backfillRef = useRef<number | null>(null);
  // A page that failed is not asked for again and again.
  const failedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!enabled || !query.data || firstLoadedPage <= 1) return;
    const target = firstLoadedPage - 1;
    if (target < 1 || target === backfillRef.current || failedRef.current.has(target)) return;
    backfillRef.current = target;

    void (async () => {
      try {
        const data = await fetchPage(target);
        queryClient.setQueryData<InfiniteData<Paginated<T>>>(queryKey, (old) => {
          if (!old) return old;
          if (old.pages.some((page) => page.page === target)) return old;
          return { ...old, pages: [...old.pages, data] };
        });
      } catch {
        // The earlier page stays unread; the table still shows the page that opened.
        failedRef.current.add(target);
      } finally {
        backfillRef.current = null;
      }
    })();
    // `query.data` is read through `firstLoadedPage`, so it is listed by that value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, firstLoadedPage, queryKey, queryClient, fetchPage]);

  return {
    /** The pages read so far, in order, so the desktop pager can show the one it asks for. */
    pages,
    /** Every row read so far, for the endless mobile feed. */
    rows: pages.flatMap((page) => page.items),
    loadedPages: pages.length,
    /** The lowest page that is loaded; rows of a lower page are shown by its index. */
    firstPage: firstLoadedPage,
    /** The highest page that is loaded; the next request asks for the page after it. */
    lastPage: lastPage?.page ?? startPage,
    total: lastPage?.total ?? 0,
    totalPages: Math.max(1, lastPage?.totalPages ?? 1),
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

export type ServerList<T> = ReturnType<typeof useServerList<T>>;

/** The rows of the page the desktop pager shows; a page not read yet stays empty until it loads. */
export function pageRowsOf<T>(list: ServerList<T>, page: number): T[] {
  return list.pages[page - list.firstPage]?.items ?? [];
}

/** The page a table tab shows, when the page comes from the URL instead of the tab itself. */
export type PageControl = { page: number; setPage: (page: number) => void };

/** Builds the pager handlers: the next page is read from the service before it is shown. */
export function useServerPager<T>(list: ServerList<T>, page: number, setPage: (page: number) => void) {
  // A page opened from its address (`?page=3`) is read first, so the table never waits on an empty page.
  const { lastPage, hasNextPage, isFetchingNextPage, fetchNextPage } = list;
  useEffect(() => {
    if (page <= lastPage || !hasNextPage || isFetchingNextPage) return;
    void fetchNextPage();
  }, [page, lastPage, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const goToPage = async (next: number) => {
    if (next < 1 || next > list.totalPages) return;
    if (next > list.lastPage && list.hasNextPage) await list.fetchNextPage();
    setPage(next);
  };

  return {
    page,
    totalPages: list.totalPages,
    onPageChange: (next: number) => void goToPage(next),
    isDisabled: list.isFetchingNextPage,
  };
}

/**
 * A table tab: the rows of the page its pager asks the service for, plus the pager itself.
 * The page is not sliced here; a page not read yet is fetched before it is shown. A tab whose page
 * lives in the URL passes that control in, so Back returns to the same page of the same tab.
 */
export function usePagedTab<T>(list: ServerList<T>, control?: PageControl) {
  const [tabPage, setTabPage] = useState(1);
  const page = control?.page ?? tabPage;
  const setPage = control?.setPage ?? setTabPage;
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);

  return {
    rows: pageRowsOf(list, page),
    /** Every row read so far, for the endless mobile feed. */
    allRows: list.rows,
    feed,
    isLoading: list.isLoading,
    isError: list.isError,
    error: list.error,
    pager,
  };
}

/** Reads the next page whenever the end of the mobile feed comes into view. */
export function useServerFeed<T>(list: ServerList<T>) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = list;

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, list.loadedPages]);

  return {
    sentinelRef,
    hasMore: hasNextPage,
    isLoadingMore: isFetchingNextPage,
  };
}
