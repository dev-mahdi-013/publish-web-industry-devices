import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { Paginated } from "@/shared/types/api";

/**
 * A list the service pages itself: every page is a request of its own (`?page=`), and the pager of
 * the table shows `meta.total_pages` instead of slicing a fully loaded list.
 */
export function useServerList<T>(
  queryKey: readonly unknown[],
  fetchPage: (page: number) => Promise<Paginated<T>>,
  enabled = true,
) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled,
  });

  const pages = query.data?.pages ?? [];
  const lastPage = pages[pages.length - 1];

  return {
    /** The pages read so far, in order, so the desktop pager can show the one it asks for. */
    pages,
    /** Every row read so far, for the endless mobile feed. */
    rows: pages.flatMap((page) => page.items),
    loadedPages: pages.length,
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
  return list.pages[page - 1]?.items ?? [];
}

/** The page a table tab shows, when the page comes from the URL instead of the tab itself. */
export type PageControl = { page: number; setPage: (page: number) => void };

/** Builds the pager handlers: the next page is read from the service before it is shown. */
export function useServerPager<T>(list: ServerList<T>, page: number, setPage: (page: number) => void) {
  // A page opened from its address (`?page=3`) is read first, so the table never waits on an empty page.
  const { loadedPages, hasNextPage, isFetchingNextPage, fetchNextPage } = list;
  useEffect(() => {
    if (page <= loadedPages || !hasNextPage || isFetchingNextPage) return;
    void fetchNextPage();
  }, [page, loadedPages, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const goToPage = async (next: number) => {
    if (next < 1 || next > list.totalPages) return;
    if (next > list.loadedPages) {
      if (!list.hasNextPage) return;
      await list.fetchNextPage();
    }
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

  return {
    rows: pageRowsOf(list, page),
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
