import { useState } from "react";
import { Button, Modal, Spinner } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusFilterMenu } from "@/shared/components/StatusFilterMenu";
import { ListToolbar } from "@/shared/components/ListToolbar";
import {
  pageRowsOf,
  useServerFeed,
  useServerPager,
} from "@/shared/hooks/useServerPagination";
import { AlertBillsTable } from "../components/AlertBillsTable";
import { BillCard, BillsTable } from "../components/BillsTable";
import { WaterMeterDialog } from "@/features/contracts/components/WaterMeterDialog";
import { WasteBillsTable } from "../components/WasteBillsTable";
import {
  billStatusOptions,
  feeTabs,
  financialFeeTabs,
  type BillStatusFilter,
  billTabLabels,
  emptyBillsMessage,
  waterSortOptions,
  type BillRow,
  type FeeTabId,
} from "../data";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useExportDownload } from "@/shared/hooks/useExportDownload";
import { useUrlPage, useUrlTab } from "@/shared/hooks/useUrlState";
import {
  useAlertBills,
  useApproveWarns,
  useApproveWasteBills,
  useApproveWaterBills,
  useWasteBills,
  useWaterBills,
} from "../hooks/useFeeBills";
import { exportWaterBills } from "../api/bills.api";

const waterFilterOptions = [
  { id: "all", label: "همه" },
  { id: "notApproved", label: "ثبت شده" },
  { id: "approved", label: "تایید شده" },
  { id: "excess", label: "دارای مصرف مازاد" },
  { id: "broken", label: "کنتور خراب" },
  { id: "reset", label: "کنتور ریست شده" },
] as const;

type WaterFilterId = (typeof waterFilterOptions)[number]["id"];

/** «شهرداری صنعتی - فنی (مشاهده قبض)»: the bills recorded for every company. */
export function FeePage() {
  const isFinancial = useIsFinancialAgent();
  const tabs = isFinancial ? financialFeeTabs : feeTabs;
  // The tab and the page live in the URL, so Back returns to the same tab of the same page.
  const [tab, setTab] = useUrlTab<FeeTabId>("tab", tabs);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<BillStatusFilter>("notApproved");
  const [waterFilter, setWaterFilter] = useState<WaterFilterId>("all");
  const [page, setPage] = useUrlPage();
  /** Selected rows, by their row id. */
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [meterRow, setMeterRow] = useState<BillRow | null>(null);
  const [waterSort, setWaterSort] = useState("");
  // The search goes to the server after a short pause, so typing does not send a request per key.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  // An emptied search (also the reset on a tab change) applies at once. Waiting for the pause would
  // let the new tab read the old text first and then read again without it: two requests.
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;
  const canApproveWater = isFinancial && tab === "water";
  const canApproveWaste = isFinancial && tab === "waste";
  const waterState: BillStatusFilter | "all" =
    waterFilter === "notApproved" || waterFilter === "approved" ? waterFilter : "all";
  const waterList = useWaterBills(
    canApproveWater ? waterState : status,
    debouncedQuery,
    tab === "water",
    canApproveWater ? waterSort : "",
    canApproveWater
      ? {
          hasExcessWaterUsage: waterFilter === "excess",
          meterIsBroken: waterFilter === "broken",
          meterIsReset: waterFilter === "reset",
        }
      : {},
  );
  const waterPager = useServerPager(waterList, page, setPage);
  const waterFeed = useServerFeed(waterList);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageRows = pageRowsOf(waterList, page);

  // The alert rows are the same cached query the alerts table reads, so this costs no extra request.
  const alertsQuery = useAlertBills(
    status,
    debouncedQuery,
    !isFinancial && tab === "wastewater-alerts",
  );
  const wasteList = useWasteBills(status, debouncedQuery, canApproveWaste);
  const approveMutation = useApproveWarns();
  const approveWasteMutation = useApproveWasteBills();
  const approveWaterMutation = useApproveWaterBills();
  const exportFile = useExportDownload();

  const canApproveAlerts = !isFinancial && tab === "wastewater-alerts";
  const activeApprove = canApproveWater
    ? approveWaterMutation
    : canApproveWaste
      ? approveWasteMutation
      : approveMutation;

  const approve = () => {
    if (selected.size === 0) return;
    setIsConfirmOpen(true);
  };

  const confirmApprove = () => {
    const rows = canApproveWater
      ? waterList.rows
      : canApproveWaste
        ? wasteList.rows
        : alertsQuery.rows;
    const ids = rows
      .filter((row) => selected.has(row.id) && row.apiId)
      .map((row) => row.apiId as string);
    if (ids.length === 0) return;
    activeApprove.mutate(ids, {
      onSuccess: () => {
        setSelected(new Set());
        setIsConfirmOpen(false);
      },
    });
  };

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          {/* The tabs take their own line until 2xl; only there do the filters join them, so
              the status pill and the search field are never squeezed into a wrapped label. */}
          <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between 2xl:gap-5">
            <SegmentedTabs
              className="xl:min-w-0 xl:flex-1"
              items={tabs}
              value={tab}
              onChange={(next) => {
                // The tab change already drops `?page` from the URL.
                setTab(next);
                // Each tab has its own search, so the text does not carry over to another tab.
                setQuery("");
                setSelected(new Set());
              }}
            />

            {canApproveWater ? (
              <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap xl:shrink-0">
                <ListToolbar
                  filter={waterFilter}
                  filterOptions={waterFilterOptions}
                  sort={waterSort}
                  sortOptions={waterSortOptions}
                  isDownloading={exportFile.isDownloading}
                  onDownload={() => {
                    void exportFile.download(
                      () =>
                        exportWaterBills({
                          state:
                            waterState === "approved"
                              ? 2
                              : waterState === "notApproved"
                                ? 1
                                : undefined,
                          searchKeyword: debouncedQuery,
                          sort: waterSort ? Number(waterSort) : undefined,
                          filters: {
                            hasExcessWaterUsage: waterFilter === "excess",
                            meterIsBroken: waterFilter === "broken",
                            meterIsReset: waterFilter === "reset",
                          },
                        }),
                      "water_sewage_export.xlsx",
                    );
                  }}
                  onFilterChange={(next) => {
                    setWaterFilter(next as WaterFilterId);
                    setPage(1);
                    setSelected(new Set());
                  }}
                  onSortChange={(next) => {
                    setWaterSort(next);
                    setPage(1);
                    setSelected(new Set());
                  }}
                />
                <SearchField
                  className="w-full sm:w-[220px] xl:w-[240px]"
                  isCompactText
                  isSoft
                  placeholder="جست و جو"
                  value={query}
                  onChange={(value) => {
                    setQuery(value);
                    setPage(1);
                    setSelected(new Set());
                  }}
                />
                <Button
                  className="h-9 w-full rounded-full bg-(--dash-action) px-6 text-sm font-medium whitespace-nowrap text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  isDisabled={selected.size === 0 || activeApprove.isPending}
                  onPress={approve}
                >
                  تایید کردن
                </Button>
              </div>
            ) : (
              /* On mobile the status pill drops below the search field; from sm they share a line. */
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 2xl:shrink-0">
                <div className="order-last w-full sm:order-none sm:w-auto sm:shrink-0">
                  <StatusFilterMenu
                    className="w-full justify-start gap-2 sm:w-auto"
                    options={[...billStatusOptions]}
                    value={status}
                    onChange={(id) => {
                      setStatus(id as BillStatusFilter);
                      setPage(1);
                      setSelected(new Set());
                    }}
                  />
                </div>

                {/* The alerts tab has no search box: the approve button sits where the search
                    field is in the other tabs, disabled until a row is checked. */}
                {tab !== "wastewater-alerts" && (
                  <div className="order-first w-full sm:order-none sm:w-auto sm:shrink-0">
                    <SearchField
                      className="w-full sm:w-[240px] 2xl:w-[260px]"
                      isCompactText
                      isSoft
                      placeholder="جست و جو"
                      value={query}
                      onChange={(value) => {
                        setQuery(value);
                        setPage(1);
                        setSelected(new Set());
                      }}
                    />
                  </div>
                )}

                {(canApproveAlerts || canApproveWaste) && (
                  <div className="order-first w-full sm:order-none sm:w-auto sm:shrink-0">
                    <Button
                      className="h-10 w-full max-w-full rounded-full bg-(--dash-action) px-6 text-base font-medium whitespace-nowrap text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-[200px] 2xl:w-[240px]"
                      isDisabled={selected.size === 0 || activeApprove.isPending}
                      onPress={approve}
                    >
                      تایید کردن
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {tab === "water" ? (
            waterList.isLoading ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
                <Spinner size="sm" />
                در حال دریافت قبوض...
              </div>
            ) : waterList.isError ? (
              <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
                {getErrorMessage(waterList.error, "دریافت قبوض آب و فاضلاب انجام نشد")}
              </p>
            ) : waterList.total === 0 ? (
              <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
                {emptyBillsMessage(billTabLabels.water, debouncedQuery)}
              </p>
            ) : (
                <>
                  <div className="hidden lg:block">
                    <BillsTable
                      rows={pageRows}
                      selected={canApproveWater ? selected : undefined}
                      onSelectedChange={canApproveWater ? setSelected : undefined}
                      onViewMeter={setMeterRow}
                    />
                  </div>

                  <div className="flex flex-col gap-3 lg:hidden">
                    {waterList.rows.map((row) => (
                      <BillCard key={row.id} row={row} />
                    ))}

                    {waterFeed.hasMore && (
                      <FeedLoader
                        isLoading={waterFeed.isLoadingMore}
                        sentinelRef={waterFeed.sentinelRef}
                      />
                    )}
                  </div>

                  <div className="hidden px-2 lg:block">
                    <SimplePagination {...waterPager} />
                  </div>
                </>
            )
          ) : tab === "wastewater-alerts" ? (
            <AlertBillsTable
              key={`${debouncedQuery}-${status}`}
              pageControl={{ page, setPage }}
              query={debouncedQuery}
              selected={selected}
              status={status}
              onSelectedChange={setSelected}
            />
          ) : (
            // A new query remounts the table so its own pager starts from page 1 again.
            <WasteBillsTable
              key={`${debouncedQuery}-${status}`}
              pageControl={{ page, setPage }}
              query={debouncedQuery}
              selected={canApproveWaste ? selected : undefined}
              status={status}
              onSelectedChange={canApproveWaste ? setSelected : undefined}
            />
          )}
        </div>
      </section>

      <WaterMeterDialog
        row={
          meterRow
            ? {
                previous: meterRow.previous,
                imageId: meterRow.imageId,
                current: meterRow.current,
                consumption: meterRow.consumption,
                excess: meterRow.excess,
                agent: meterRow.agent,
                status: "registered",
                alerts: meterRow.alerts,
                date: meterRow.date,
                time: meterRow.time,
                owner: meterRow.owner,
                ownerNationalId: meterRow.ownerNationalId,
                ownerEmployees: meterRow.ownerEmployees,
                state: meterRow.state,
                isBroken: meterRow.isBroken,
                isReset: meterRow.isReset,
                isFirst: meterRow.isFirst,
                subscription: meterRow.subscription,
                netSubscription: meterRow.netSubscription,
                waterCost: meterRow.waterCost,
                excessCost: meterRow.excessCost,
                humanWaste: meterRow.humanWaste,
                industrialWaste: meterRow.industrialWaste,
                humanWasteCost: meterRow.humanWasteCost,
                industrialWasteCost: meterRow.industrialWasteCost,
                pollutionFines: meterRow.pollutionFines,
                sewageCost: meterRow.sewageCost,
                branchSize: meterRow.branchSize,
                branchDisplaySize: meterRow.branchDisplaySize,
                personCount: meterRow.personCount,
              }
            : null
        }
        onOpenChange={(isOpen) => {
          if (!isOpen) setMeterRow(null);
        }}
      />

      <Modal.Backdrop
        isOpen={isConfirmOpen}
        variant="blur"
        onOpenChange={(isOpen) => {
          if (!isOpen) setIsConfirmOpen(false);
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label={
              canApproveWater
                ? "تایید قبوض آب"
                : canApproveWaste
                  ? "تایید زباله و نخاله"
                  : "تایید اخطارها"
            }
            className="max-w-[420px] rounded-[24px] bg-white p-5"
            dir="rtl"
          >
            <Modal.Body className="flex flex-col gap-4 p-0">
              <p className="text-base font-medium text-(--dash-ink)">
                {canApproveWater
                  ? "آیا از تایید قبوض آب انتخاب‌شده مطمئن هستید؟"
                  : canApproveWaste
                    ? "آیا از تایید زباله و نخاله انتخاب‌شده مطمئن هستید؟"
                    : "آیا از تایید اخطارهای انتخاب‌شده مطمئن هستید؟"}
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  className="rounded-full px-6"
                  isDisabled={activeApprove.isPending}
                  variant="secondary"
                  onPress={() => setIsConfirmOpen(false)}
                >
                  لغو
                </Button>
                <Button
                  className="rounded-full bg-(--dash-action) px-6 text-white"
                  isDisabled={activeApprove.isPending}
                  onPress={confirmApprove}
                >
                  {activeApprove.isPending ? "در حال تایید..." : "تایید"}
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
