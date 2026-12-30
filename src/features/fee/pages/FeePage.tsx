import { useMemo, useState } from "react";
import { Button, Modal, Spinner } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SearchField } from "@/shared/components/SearchField";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { SimplePagination } from "@/shared/components/SimplePagination";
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
  billTableStatusOptions,
  branchSizeOptions,
  feeTabs,
  financialFeeTabs,
  billTabLabels,
  emptyBillsMessage,
  waterBooleanFilterOptions,
  waterSortOptions,
  wasteSortOptions,
  type BillRow,
  type FeeTabId,
} from "../data";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useExportDownload } from "@/shared/hooks/useExportDownload";
import { useUrlPage, useUrlTab } from "@/shared/hooks/useUrlState";
import type { TableFilterField } from "@/shared/components/TableFilterPanel";
import { isValidJalaliDate, jalaliToDate } from "@/lib/date";
import {
  useAlertBills,
  useApproveWarns,
  useApproveWasteBills,
  useApproveWaterBills,
  useWasteBills,
  useWaterBills,
} from "../hooks/useFeeBills";
import {
  exportWasteBills,
  exportWaterBills,
  type AlertBillFilters,
  type BillTableFilterStatus,
} from "../api/bills.api";

const baseWaterFilterFields: readonly TableFilterField[] = [
  { id: "branch", label: "سایز انشعاب", options: branchSizeOptions },
  { id: "state", label: "وضعیت", options: billTableStatusOptions },
  { id: "excess", label: "مصرف مازاد", options: waterBooleanFilterOptions.excess },
  { id: "reset", label: "ریست کنتور", options: waterBooleanFilterOptions.reset },
  { id: "broken", label: "خرابی کنتور", options: waterBooleanFilterOptions.broken },
  { id: "date", label: "تاریخ", type: "date" },
];

const baseWasteFilterFields: readonly TableFilterField[] = [
  { id: "state", label: "وضعیت", options: billTableStatusOptions },
  { id: "date", label: "تاریخ", type: "date" },
];

const baseAlertFilterFields: readonly TableFilterField[] = [
  { id: "state", label: "وضعیت", options: billTableStatusOptions },
];

function statusOfFilter(value: string | undefined): BillTableFilterStatus {
  if (value === "registered") return "notApproved";
  if (value === "approved") return "approved";
  if (value === "applied") return "notApplied";
  return "all";
}

function stateNumberOfFilter(value: string | undefined) {
  if (value === "registered") return 1;
  if (value === "approved") return 2;
  if (value === "applied") return 3;
  return undefined;
}

function boolOfFilter(value: string | undefined) {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

function dateRangeOfFilter(value: string | undefined): { from?: number; to?: number } {
  if (!value) return {};
  const [fromText = "", toText = ""] = value.split("|");
  const parse = (text: string) => {
    if (!isValidJalaliDate(text)) return undefined;
    const [jy = 0, jm = 0, jd = 0] = text.split("/").map(Number);
    return jalaliToDate({ jy, jm, jd }).getTime();
  };
  const from = parse(fromText);
  const toDay = parse(toText);
  return { from, to: toDay === undefined ? undefined : toDay + 24 * 60 * 60 * 1000 - 1 };
}

/** «شهرداری صنعتی - فنی (مشاهده قبض)»: the bills recorded for every company. */
export function FeePage() {
  const isFinancial = useIsFinancialAgent();
  const tabs = isFinancial ? financialFeeTabs : feeTabs;
  const waterFilterFields = useMemo(
    () =>
      isFinancial
        ? baseWaterFilterFields.map((field) =>
            field.id === "state" ? { ...field, required: true } : field,
          )
        : baseWaterFilterFields,
    [isFinancial],
  );
  const wasteFilterFields = useMemo(
    () =>
      isFinancial
        ? baseWasteFilterFields.map((field) =>
            field.id === "state" ? { ...field, required: true } : field,
          )
        : baseWasteFilterFields,
    [isFinancial],
  );
  // The tab and the page live in the URL, so Back returns to the same tab of the same page.
  const [tab, setTab] = useUrlTab<FeeTabId>("tab", tabs);
  const [query, setQuery] = useState("");
  const [waterFilters, setWaterFilters] = useState<Record<string, string>>(() =>
    isFinancial ? { state: "registered" } : ({} as Record<string, string>),
  );
  const [wasteFilters, setWasteFilters] = useState<Record<string, string>>(() =>
    isFinancial ? { state: "registered" } : ({} as Record<string, string>),
  );
  const [alertFilters, setAlertFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useUrlPage();
  /** Selected rows, by their row id. */
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [meterRow, setMeterRow] = useState<BillRow | null>(null);
  const [waterSort, setWaterSort] = useState("");
  const [wasteSort, setWasteSort] = useState("");
  // The search goes to the server after a short pause, so typing does not send a request per key.
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  // An emptied search (also the reset on a tab change) applies at once. Waiting for the pause would
  // let the new tab read the old text first and then read again without it: two requests.
  const debouncedQuery = trimmedQuery === "" ? "" : delayedQuery;
  const showBillToolbar = tab === "water" || tab === "waste";
  const waterStatus = statusOfFilter(waterFilters.state);
  const wasteStatus = statusOfFilter(wasteFilters.state);
  const canApproveWater = isFinancial && tab === "water" && waterFilters.state !== "applied";
  const canApproveWaste = isFinancial && tab === "waste" && wasteFilters.state !== "applied";
  const alertStatus = statusOfFilter(alertFilters.state);
  const waterRange = dateRangeOfFilter(waterFilters.date);
  const wasteRange = dateRangeOfFilter(wasteFilters.date);
  const alertRange = dateRangeOfFilter(alertFilters.date);
  const alertApiFilters: AlertBillFilters = {
    branchSize: alertFilters.branch ? Number(alertFilters.branch) : undefined,
    ...alertRange,
    hasExcessWaterUsage: boolOfFilter(alertFilters.excess),
  };
  const waterList = useWaterBills(waterStatus, debouncedQuery, tab === "water", waterSort, {
    branchSize: waterFilters.branch ? Number(waterFilters.branch) : undefined,
    ...waterRange,
    hasExcessWaterUsage: boolOfFilter(waterFilters.excess),
    meterIsBroken: boolOfFilter(waterFilters.broken),
    meterIsReset: boolOfFilter(waterFilters.reset),
  });
  const waterPager = useServerPager(waterList, page, setPage);
  const waterFeed = useServerFeed(waterList);

  // The page the pager asked the service for; mobile keeps its endless feed.
  const pageRows = pageRowsOf(waterList, page);

  // The alert rows are the same cached query the alerts table reads, so this costs no extra request.
  const alertsQuery = useAlertBills(
    alertStatus,
    debouncedQuery,
    !isFinancial && tab === "wastewater-alerts",
    alertApiFilters,
  );
  const wasteList = useWasteBills(
    wasteStatus,
    debouncedQuery,
    tab === "waste",
    wasteSort,
    wasteRange,
  );
  const approveMutation = useApproveWarns();
  const approveWasteMutation = useApproveWasteBills();
  const approveWaterMutation = useApproveWaterBills();
  const exportFile = useExportDownload();

  const activeApprove = canApproveWater
    ? approveWaterMutation
    : canApproveWaste
      ? approveWasteMutation
      : approveMutation;

  const approve = () => {
    if (selected.size === 0) return;
    setIsConfirmOpen(true);
  };

  const downloadBills = () => {
    if (tab === "water") {
      void exportFile.download(
        () =>
          exportWaterBills({
            financial: isFinancial,
            state: stateNumberOfFilter(waterFilters.state),
            searchKeyword: debouncedQuery,
            sort: waterSort ? Number(waterSort) : undefined,
            filters: {
              branchSize: waterFilters.branch ? Number(waterFilters.branch) : undefined,
              ...waterRange,
              hasExcessWaterUsage: boolOfFilter(waterFilters.excess),
              meterIsBroken: boolOfFilter(waterFilters.broken),
              meterIsReset: boolOfFilter(waterFilters.reset),
            },
          }),
        "water_sewage_export.xlsx",
      );
      return;
    }
    void exportFile.download(
      () =>
        exportWasteBills({
          financial: isFinancial,
          state: stateNumberOfFilter(wasteFilters.state),
          searchKeyword: debouncedQuery,
          sort: wasteSort ? Number(wasteSort) : undefined,
          ...wasteRange,
        }),
      "garbage_waste_export.xlsx",
    );
  };

  const isUndoApprove =
    (canApproveWater && waterFilters.state === "approved") ||
    (canApproveWaste && wasteFilters.state === "approved");
  const approveToState = isUndoApprove ? 1 : 2;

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
    const variable =
      canApproveWater || canApproveWaste ? { ids, toState: approveToState } : ids;
    activeApprove.mutate(variable as never, {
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

            {showBillToolbar ? (
              <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap xl:shrink-0">
                <ListToolbar
                  filterFields={tab === "water" ? waterFilterFields : wasteFilterFields}
                  filterValues={tab === "water" ? waterFilters : wasteFilters}
                  sort={tab === "water" ? waterSort : wasteSort}
                  sortOptions={tab === "water" ? waterSortOptions : wasteSortOptions}
                  isDownloading={exportFile.isDownloading}
                  onApplyFilters={(next) => {
                    if (tab === "water") setWaterFilters(next);
                    else setWasteFilters(next);
                    setPage(1);
                    setSelected(new Set());
                  }}
                  onClearFilters={() => {
                    if (tab === "water") setWaterFilters(isFinancial ? { state: "registered" } : {});
                    else setWasteFilters(isFinancial ? { state: "registered" } : {});
                    setPage(1);
                    setSelected(new Set());
                  }}
                  onDownload={downloadBills}
                  onSortChange={(next) => {
                    if (tab === "water") setWaterSort(next);
                    else setWasteSort(next);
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
                {(canApproveWater || canApproveWaste) && (
                  <Button
                    className="h-9 w-full rounded-full bg-(--dash-action) px-6 text-sm font-medium whitespace-nowrap text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    isDisabled={selected.size === 0 || activeApprove.isPending}
                    onPress={approve}
                  >
                    {isUndoApprove ? "لغو تایید" : "تایید کردن"}
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3 2xl:shrink-0">
                <ListToolbar
                  filterFields={baseAlertFilterFields}
                  filterValues={alertFilters}
                  panelLabel="فیلتر وضعیت"
                  showDownload={false}
                  showSort={false}
                  sort=""
                  sortOptions={[]}
                  onApplyFilters={(next) => {
                    setAlertFilters(next);
                    setPage(1);
                    setSelected(new Set());
                  }}
                  onClearFilters={() => {
                    setAlertFilters({});
                    setPage(1);
                    setSelected(new Set());
                  }}
                  onDownload={() => undefined}
                  onSortChange={() => undefined}
                />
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
              key={`${debouncedQuery}-${alertStatus}-${alertFilters.branch ?? ""}-${alertFilters.excess ?? ""}-${alertFilters.date ?? ""}`}
              filters={alertApiFilters}
              pageControl={{ page, setPage }}
              query={debouncedQuery}
              selected={selected}
              status={alertStatus}
              onSelectedChange={setSelected}
            />
          ) : (
            // A new query remounts the table so its own pager starts from page 1 again.
            <WasteBillsTable
              key={`${debouncedQuery}-${wasteStatus}-${wasteSort}-${wasteFilters.date ?? ""}`}
              filters={wasteRange}
              pageControl={{ page, setPage }}
              query={debouncedQuery}
              selected={canApproveWaste ? selected : undefined}
              sort={wasteSort}
              status={wasteStatus}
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
                ? isUndoApprove
                  ? "لغو تایید قبوض آب"
                  : "تایید قبوض آب"
                : canApproveWaste
                  ? isUndoApprove
                    ? "لغو تایید زباله و نخاله"
                    : "تایید زباله و نخاله"
                  : "تایید اخطارها"
            }
            className="max-w-[420px] rounded-[24px] bg-white p-5"
            dir="rtl"
          >
            <Modal.Body className="flex flex-col gap-4 p-0">
              <p className="text-base font-medium text-(--dash-ink)">
                {canApproveWater
                  ? isUndoApprove
                    ? "آیا از لغو تایید قبوض آب انتخاب‌شده مطمئن هستید؟"
                    : "آیا از تایید قبوض آب انتخاب‌شده مطمئن هستید؟"
                  : canApproveWaste
                    ? isUndoApprove
                      ? "آیا از لغو تایید زباله و نخاله انتخاب‌شده مطمئن هستید؟"
                      : "آیا از تایید زباله و نخاله انتخاب‌شده مطمئن هستید؟"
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
                  {activeApprove.isPending
                    ? isUndoApprove
                      ? "در حال لغو تایید..."
                      : "در حال تایید..."
                    : isUndoApprove
                      ? "لغو تایید"
                      : "تایید"}
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
