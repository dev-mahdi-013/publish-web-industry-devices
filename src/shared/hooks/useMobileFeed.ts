import { useEffect, useRef, useState } from "react";

/**
 * The endless feed the mobile layout uses instead of the desktop pager: each time the list end
 * comes into view, a spinner shows while the next batch of items is being fetched.
 */
export function useMobileFeed(total: number, pageSize: number, resetKey?: unknown) {
  const [count, setCount] = useState(pageSize);
  const [isLoadingMore, setLoadingMore] = useState(false);
  const isLoadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // A new tab or search starts the feed again from the first batch.
  useEffect(() => {
    isLoadingRef.current = false;
    setLoadingMore(false);
    setCount(pageSize);
  }, [resetKey, pageSize]);

  const hasMore = count < total;

  useEffect(() => {
    if (!hasMore) return;
    const node = sentinelRef.current;
    if (!node) return;

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || isLoadingRef.current) return;
        isLoadingRef.current = true;
        setLoadingMore(true);
        timer = window.setTimeout(() => {
          setCount((value) => Math.min(value + pageSize, total));
          isLoadingRef.current = false;
          setLoadingMore(false);
        }, 700);
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [hasMore, total, count, pageSize]);

  return { count, hasMore, isLoadingMore, sentinelRef };
}
