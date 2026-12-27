import { Button, Spinner } from "@heroui/react";
import { EyeIcon } from "@solar-icons/react/linear/eye";
import { useCallback } from "react";
import { useNavigate } from "react-router";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { FeedLoader, MobileField } from "@/shared/components/MobileFeed";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { SimplePagination } from "@/shared/components/SimplePagination";
import {
  pageRowsOf,
  useServerFeed,
  useServerList,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { useUrlPage, useUrlTab } from "@/shared/hooks/useUrlState";
import { getErrorMessage } from "@/lib/http";
import { listFormulas, type FormulaListRow } from "../api";
import { formulaTabs, type FormulaTabId } from "../data";

export function FormulasPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useUrlTab<FormulaTabId>("tab", formulaTabs);
  const [page, setPage] = useUrlPage();

  const fetchPage = useCallback((next: number) => listFormulas(tab, next), [tab]);
  const list = useServerList(["financial-formulas-list", tab], fetchPage, true, page);
  const pager = useServerPager(list, page, setPage);
  const feed = useServerFeed(list);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const rows = pageRowsOf(list, page);

  const viewButton = (row: FormulaListRow) => (
    <ActionIconButton label="مشاهده فرمول" onClick={() => navigate(`/formulas/${row.id}?type=${tab}`)}>
      <EyeIcon aria-hidden className="size-4 text-white" />
    </ActionIconButton>
  );

  const cells = rows.map((row) => [
    <span className="font-medium whitespace-nowrap">{row.name}</span>,
    <span dir="ltr">{row.createdAt}</span>,
    viewButton(row),
  ]);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-5">
            <SegmentedTabs
              className="lg:max-w-[760px] lg:flex-1"
              items={formulaTabs}
              value={tab}
              // The tab change already drops `?page` from the URL.
              onChange={setTab}
            />
            <Button
              className="h-10 w-full rounded-full bg-(--dash-action) px-6 text-sm font-medium whitespace-nowrap text-white lg:w-auto lg:shrink-0"
              onPress={() => navigate(`/formulas/new?type=${tab}`)}
            >
              ایجاد فرمول جدید
            </Button>
          </div>

          {list.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت فرمول‌ها...
            </div>
          ) : list.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(list.error, "دریافت فرمول‌ها انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              فرمولی ثبت نشده است.
            </p>
          ) : (
            <>
              <div className="hidden lg:block">
                <DataTable
                  columns={["نام محاسبه", "تاریخ ایجاد", "عملیات"]}
                  headerDividers
                  minWidthClassName="min-w-[560px]"
                  rows={cells}
                />
              </div>

              <div className="flex flex-col gap-3 lg:hidden">
                {list.rows.map((row) => (
                  <article
                    key={row.id}
                    className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4"
                  >
                    <div className="flex flex-col gap-2.5">
                      <MobileField isBold label="نام محاسبه" value={row.name} />
                      <MobileField isLtr label="تاریخ ایجاد" value={row.createdAt} />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="shrink-0 text-caption text-(--dash-muted)">عملیات</span>
                      {viewButton(row)}
                    </div>
                  </article>
                ))}

                {feed.hasMore && (
                  <FeedLoader isLoading={feed.isLoadingMore} sentinelRef={feed.sentinelRef} />
                )}
              </div>

              <div className="hidden px-2 lg:block">
                <SimplePagination {...pager} />
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
