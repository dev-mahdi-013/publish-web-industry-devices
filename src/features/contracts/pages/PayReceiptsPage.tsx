import { Spinner } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { fetchPayReceipts } from "../api/contracts.api";
import { PayReceiptCard, PaymentsTable, PayReceiptDialog } from "../components/PaymentsTable";
import type { PayReceiptRow } from "../data";

const MOBILE_BATCH = 8;

export function PayReceiptsPage() {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const [receiptRow, setReceiptRow] = useState<PayReceiptRow | null>(null);
  const [visible, setVisible] = useState(MOBILE_BATCH);
  const [isLoadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const query = useQuery({
    queryKey: ["industry", "pay-receipts-page", roleId],
    queryFn: () => fetchPayReceipts(),
  });
  const rows = query.data ?? [];
  const hasMore = visible < rows.length;

  useEffect(() => {
    if (!hasMore) return;
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setLoadingMore(true);
        window.setTimeout(() => {
          setVisible((value) => value + MOBILE_BATCH);
          setLoadingMore(false);
        }, 250);
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, visible]);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="mb-4 flex items-center justify-between gap-3">
          <h1 className="text-body font-bold text-(--dash-ink)">رسیدهای پرداخت</h1>
        </header>
        {query.isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
            <Spinner size="sm" />
            در حال دریافت رسیدها...
          </div>
        ) : query.isError ? (
          <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
            {getErrorMessage(query.error, "دریافت رسیدهای پرداخت انجام نشد")}
          </p>
        ) : rows.length === 0 ? (
          <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
            رسیدی ثبت نشده است.
          </p>
        ) : (
          <>
            <div className="hidden lg:block">
              <PaymentsTable rows={rows} onViewReceipt={setReceiptRow} />
            </div>
            <div className="flex flex-col gap-3 lg:hidden">
              {rows.slice(0, visible).map((row) => (
                <PayReceiptCard key={row.id} row={row} onViewReceipt={setReceiptRow} />
              ))}
              {hasMore && <FeedLoader isLoading={isLoadingMore} sentinelRef={sentinelRef} />}
            </div>
          </>
        )}
      </section>

      <PayReceiptDialog
        row={receiptRow}
        onOpenChange={(isOpen) => {
          if (!isOpen) setReceiptRow(null);
        }}
      />
    </div>
  );
}
