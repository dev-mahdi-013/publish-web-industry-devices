import { useCallback } from "react";
import { useSearchParams } from "react-router";

/**
 * The page number a pager shows, kept in the URL (`?page=2`). Opening a row and coming back — or
 * simply pressing the browser's back button — finds the table on the same page again.
 */
export function useUrlPage(key = "page") {
  const [params, setParams] = useSearchParams();
  const raw = Number(params.get(key) ?? 1);
  const page = Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;

  const setPage = useCallback(
    (next: number) => {
      setParams(
        (prev) => {
          const updated = new URLSearchParams(prev);
          if (!Number.isFinite(next) || next <= 1) updated.delete(key);
          else updated.set(key, String(next));
          return updated;
        },
        // A page change replaces the entry instead of adding one, so Back leaves the list.
        { replace: true },
      );
    },
    [key, setParams],
  );

  return [page, setPage] as const;
}

/**
 * The active tab of a list, kept in the URL (`?tab=water`). An id that is not one of the tabs — a
 * hand-edited URL, or a tab that no longer exists — falls back to the first (or the given) tab.
 * Switching a tab also drops the page, so the new table starts at its first page: both happen in a
 * single write, because two writes in the same click would each start from the URL before the click.
 */
export function useUrlTab<T extends string>(
  key: string,
  tabs: readonly { id: T }[],
  fallback?: T,
  pageKey = "page",
) {
  const [params, setParams] = useSearchParams();
  const initial = (fallback ?? tabs[0]?.id) as T;
  const raw = params.get(key);
  const tab = tabs.some((item) => item.id === raw) ? (raw as T) : initial;

  const setTab = useCallback(
    (next: T) => {
      setParams(
        (prev) => {
          const updated = new URLSearchParams(prev);
          if (next === initial) updated.delete(key);
          else updated.set(key, next);
          updated.delete(pageKey);
          return updated;
        },
        { replace: true },
      );
    },
    [key, initial, pageKey, setParams],
  );

  return [tab, setTab] as const;
}
