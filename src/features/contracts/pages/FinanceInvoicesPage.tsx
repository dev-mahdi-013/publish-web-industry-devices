import eyeIconUrl from "@/assets/images/icons/eye.svg";
import printerIconUrl from "@/assets/images/icons/printer.svg";
import { Button, Spinner } from "@heroui/react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { getErrorMessage } from "@/lib/http";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { BackToListButton } from "@/shared/components/BackToListButton";
import { DataTable } from "@/shared/components/DataTable";
import { DateTimeBadges } from "@/shared/components/DateTimeBadges";
import { ListControls } from "@/shared/components/ListControls";
import { FeedLoader, MobileField } from "@/shared/components/MobileFeed";
import type { TableFilterField } from "@/shared/components/TableFilterPanel";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusChip } from "@/shared/components/StatusChip";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useExportDownload } from "@/shared/hooks/useExportDownload";
import { usePagedTab, useServerList } from "@/shared/hooks/useServerPagination";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import {
  exportGroupInvoices,
  fetchGroupInvoices,
  fetchInvoiceGroups,
  type GroupInvoiceRow,
  type InvoiceGroupRow,
  type InvoiceSort,
} from "../api/invoice-groups.api";
import { InvoiceDialog } from "../components/InvoiceDialog";
import { IssueInvoiceDialog } from "../components/IssueInvoiceDialog";
import { formatAmount, type InvoiceRow, type InvoiceStatus } from "../data";

const groupTabs = [
  { id: "1", label: "آب و فاضلاب" },
  { id: "2", label: "خدمات ماهیانه و زباله" },
] as const;

const typeLabels: Record<"1" | "2", string> = {
  "1": "آب و فاضلاب",
  "2": "خدمات ماهیانه و زباله",
};

const invoiceSortOptions = [
  { id: "1", label: "مبلغ پرداخت شده (نزولی)" },
  { id: "2", label: "مبلغ پرداخت شده (صعودی)" },
  { id: "3", label: "مبلغ فاکتور (نزولی)" },
  { id: "4", label: "مبلغ فاکتور (صعودی)" },
  { id: "5", label: "کد تفصیلی (نزولی)" },
  { id: "6", label: "کد تفصیلی (صعودی)" },
  { id: "7", label: "تاریخ ایجاد (نزولی)" },
  { id: "8", label: "تاریخ ایجاد (صعودی)" },
] as const;

const invoiceFilterFields: readonly TableFilterField[] = [
  {
    id: "type",
    label: "نوع فاکتور",
    options: [
      { id: "1", label: "آب و فاضلاب" },
      { id: "2", label: "شارژ ماهیانه" },
    ],
  },
  {
    id: "status",
    label: "وضعیت",
    options: [
      { id: "1", label: "پرداخت نشده" },
      { id: "2", label: "در حال تکمیل" },
      { id: "3", label: "پرداخت شده" },
    ],
  },
  {
    id: "adjustment",
    label: "اصلاحی",
    options: [
      { id: "with", label: "دارد" },
      { id: "without", label: "ندارد" },
    ],
  },
];

const groupStatusChip: Record<number, { label: string; tone: "success" | "warning" }> = {
  1: { label: "در حال انجام", tone: "warning" },
  2: { label: "در حال انجام", tone: "warning" },
  3: { label: "تکمیل شده", tone: "success" },
};

const groupStatus = (status: number) =>
  groupStatusChip[status] ?? { label: "نامشخص", tone: "warning" as const };

const dateCell = (value: string) =>
  value && value !== "——" ? (
    <DateTimeBadges date={value} />
  ) : (
    <span className="text-(--dash-muted)">——</span>
  );

const statusChip: Record<InvoiceStatus, { label: string; tone: "success" | "warning" | "danger" }> = {
  settling: { label: "در حال تکمیل", tone: "warning" },
  settled: { label: "تسویه", tone: "success" },
  unpaid: { label: "عدم پرداخت", tone: "danger" },
};

function CardField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-caption text-(--dash-muted)">{label}</span>
      <span className="flex min-w-0 items-center justify-end text-end text-label text-(--dash-ink)">
        {children}
      </span>
    </div>
  );
}

function GroupCard({ row, onOpen }: { row: InvoiceGroupRow; onOpen: () => void }) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="دوره" value={row.periodNumber || "——"} />
        <CardField label="وضعیت">
          <StatusChip tone={groupStatus(row.status).tone}>{groupStatus(row.status).label}</StatusChip>
        </CardField>
        <CardField label="تاریخ صدور">{dateCell(row.invoiceDate)}</CardField>
        <CardField label="صدور از">{dateCell(row.fromDate)}</CardField>
        <CardField label="صدور تا">{dateCell(row.toDate)}</CardField>
        <CardField label="مهلت پرداخت">{dateCell(row.paymentDeadline)}</CardField>
        <MobileField label="تعداد" value={row.count || "——"} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="shrink-0 text-caption text-(--dash-muted)">عملیات</span>
        <ActionIconButton label="مشاهده فاکتورها" onClick={onOpen}>
          <img alt="" aria-hidden className="size-[15px]" src={eyeIconUrl} />
        </ActionIconButton>
      </div>
    </article>
  );
}

function GroupInvoiceCard({
  row,
  onPrint,
}: {
  row: GroupInvoiceRow;
  onPrint: () => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold isLtr label="شناسه" value={row.shortId} />
        <MobileField isBold label="نام شرکت / مالک" value={row.company} />
        <MobileField isBold isLtr label="کد تفصیلی" value={row.code} />
        <MobileField label="مبلغ فاکتور" value={`${formatAmount(row.amount)} ریال`} />
        <MobileField label="مبلغ پرداخت شده" value={`${formatAmount(row.paid)} ریال`} />
        <CardField label="وضعیت">
          <StatusChip tone={statusChip[row.status].tone}>{statusChip[row.status].label}</StatusChip>
        </CardField>
        <CardField label="اصلاحیه">
          <StatusChip tone={row.hasAdjustment ? "amber" : "neutral"}>
            {row.hasAdjustment ? "دارد" : "ندارد"}
          </StatusChip>
        </CardField>
        <CardField label="تاریخ تسویه">{dateCell(row.settledAt)}</CardField>
        <MobileField label="دوره" value={row.period || "——"} />
        <CardField label="ایجاد">{dateCell(row.invoiceDate)}</CardField>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="shrink-0 text-caption text-(--dash-muted)">پرینت</span>
        <ActionIconButton label="پرینت فاکتور" onClick={onPrint}>
          <img alt="" aria-hidden className="size-[15px]" src={printerIconUrl} />
        </ActionIconButton>
      </div>
    </article>
  );
}

function toInvoiceRow(row: GroupInvoiceRow): InvoiceRow {
  return {
    subject: row.subject,
    amount: row.amount,
    paid: row.paid,
    status: row.status,
    settledAt: row.settledAt,
    period: row.period,
    createdAt: row.invoiceDate,
    payments: row.paymentList.length,
    paymentList: row.paymentList,
    adjustments: row.adjustments,
    invoiceId: row.invoiceId,
    shortId: row.shortId,
    landId: row.landId,
  };
}

function GroupInvoicesView({
  groupId,
  periodNumber,
  invoiceDate,
  invoiceType,
}: {
  groupId: string;
  periodNumber: number;
  invoiceDate: string;
  invoiceType: "1" | "2";
}) {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selectedInvoice, setSelectedInvoice] = useState<GroupInvoiceRow | null>(null);
  const exportFile = useExportDownload();
  const trimmedQuery = query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const search = trimmedQuery === "" ? "" : delayedQuery;
  const adjustment = filters.adjustment;
  const hasAdjustment = adjustment === "with" ? true : adjustment === "without" ? false : undefined;
  const status = filters.status ? (Number(filters.status) as 1 | 2 | 3) : undefined;
  const selectedType = filters.type ? (Number(filters.type) as 1 | 2) : Number(invoiceType) as 1 | 2;

  const list = useServerList(
    [
      "industry",
      "invoice-group-invoices",
      groupId,
      invoiceType,
      search,
      sort,
      adjustment ?? "all",
      status ?? 0,
      filters.type ?? "all",
    ],
    (nextPage) =>
      fetchGroupInvoices(groupId, selectedType, {
        page: nextPage,
        searchKeyword: search,
        sort: sort ? (Number(sort) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8) : undefined,
        hasAdjustment,
        status,
      }),
  );
  const paged = usePagedTab(list, { page, setPage });

  const cellsOf = (items: GroupInvoiceRow[]) =>
    items.map((row) => [
      <span className="whitespace-nowrap" dir="ltr">
        {row.shortId}
      </span>,
      <span className="whitespace-nowrap">{row.company}</span>,
      <span className="whitespace-nowrap" dir="ltr">
        {row.code}
      </span>,
      <span className="whitespace-nowrap">{`${formatAmount(row.amount)} ریال`}</span>,
      <span className="whitespace-nowrap">{`${formatAmount(row.paid)} ریال`}</span>,
      <StatusChip tone={statusChip[row.status].tone}>{statusChip[row.status].label}</StatusChip>,
      <StatusChip tone={row.hasAdjustment ? "amber" : "neutral"}>
        {row.hasAdjustment ? "دارد" : "ندارد"}
      </StatusChip>,
      dateCell(row.settledAt),
      <span className="whitespace-nowrap">{row.period || "——"}</span>,
      dateCell(row.invoiceDate),
      <ActionIconButton label="پرینت فاکتور" onClick={() => setSelectedInvoice(row)}>
        <img alt="" aria-hidden className="size-[15px]" src={printerIconUrl} />
      </ActionIconButton>,
    ]);

  return (
    <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-5">
          <div className="flex flex-col items-start gap-2">
            <span className="flex items-center gap-2 text-base font-bold text-(--dash-ink)">
              <span className="size-2 rounded-full bg-[#A4A4A4]" />
              فاکتورهای {typeLabels[invoiceType]}
              {periodNumber > 0 ? ` / دوره ${periodNumber}` : ""}
            </span>
            {invoiceDate && invoiceDate !== "——" ? (
              <DateTimeBadges date={invoiceDate} dateClassName="bg-[#F8F8F8]!" />
            ) : (
              dateCell(invoiceDate)
            )}
          </div>
          <div className="flex flex-col gap-3 xl:flex-nowrap xl:shrink-0">
            <ListControls
              filterFields={invoiceFilterFields}
              filterValues={filters}
              isDownloading={exportFile.isDownloading}
              query={query}
              searchClassName="w-full xl:w-[240px] 2xl:w-[300px]"
              sort={sort}
              sortOptions={invoiceSortOptions}
              onApplyFilters={(next) => {
                setFilters(next);
                setPage(1);
              }}
              onClearFilters={() => {
                setFilters({});
                setPage(1);
              }}
              onDownload={() => {
                void exportFile.download(
                  () =>
                    exportGroupInvoices(groupId, selectedType, {
                      searchKeyword: search,
                      sort: sort ? (Number(sort) as InvoiceSort) : undefined,
                      hasAdjustment,
                      status,
                    }),
                  "invoices_report.xlsx",
                );
              }}
              onQueryChange={(value) => {
                setQuery(value);
                setPage(1);
              }}
              onSortChange={(next) => {
                setSort(next);
                setPage(1);
              }}
            />
          </div>
        </div>

        {paged.isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
            <Spinner size="sm" />
            در حال دریافت فاکتورها...
          </div>
        ) : paged.isError ? (
          <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
            {getErrorMessage(paged.error, "دریافت فاکتورها انجام نشد")}
          </p>
        ) : list.total === 0 ? (
          <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
            فاکتوری در این گروه نیست.
          </p>
        ) : (
          <>
            <div className="hidden flex-col gap-3 lg:flex">
              <DataTable
                columns={[
                  "شناسه",
                  "نام شرکت / مالک",
                  "کد تفصیلی",
                  "مبلغ فاکتور",
                  "مبلغ پرداخت شده",
                  "وضعیت",
                  "اصلاحیه",
                  "تاریخ تسویه",
                  "دوره",
                  "ایجاد",
                  "پرینت",
                ]}
                headerDividers
                minWidthClassName="min-w-[1240px]"
                rows={cellsOf(paged.rows)}
              />
              <div className="px-2">
                <SimplePagination {...paged.pager} />
              </div>
            </div>
            <div className="flex flex-col gap-3 lg:hidden">
              {paged.allRows.map((row) => (
                <GroupInvoiceCard
                  key={row.id}
                  row={row}
                  onPrint={() => setSelectedInvoice(row)}
                />
              ))}
              {paged.feed.hasMore && (
                <FeedLoader
                  isLoading={paged.feed.isLoadingMore}
                  sentinelRef={paged.feed.sentinelRef}
                />
              )}
            </div>
          </>
        )}
      </div>

      <InvoiceDialog
        row={selectedInvoice ? toInvoiceRow(selectedInvoice) : null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelectedInvoice(null);
        }}
      />
    </section>
  );
}

export function FinanceInvoicesPage() {
  const isFinancial = useIsFinancialAgent();
  const [tab, setTab] = useState<"1" | "2">("1");
  const [page, setPage] = useState(1);
  const [issueOpen, setIssueOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const groupId = params.get("group");
  const groupPeriod = Number(params.get("period") ?? 0) || 0;
  const groupDate = params.get("date") ?? "";

  const list = useServerList(
    ["industry", "invoice-groups", tab],
    (nextPage) => fetchInvoiceGroups(Number(tab) as 1 | 2, nextPage),
    isFinancial && groupId === null,
  );
  const paged = usePagedTab(list, { page, setPage });

  if (!isFinancial) {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
          <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
            این صفحه فقط برای مدیر مالی است.
          </p>
        </section>
      </div>
    );
  }

  if (groupId !== null) {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-body font-bold text-(--dash-ink)">فاکتورها</h1>
          <BackToListButton
            onClick={() =>
              setParams(
                (prev) => {
                  const updated = new URLSearchParams(prev);
                  updated.delete("group");
                  updated.delete("period");
                  updated.delete("date");
                  return updated;
                },
                { replace: true },
              )
            }
          />
        </header>
        <GroupInvoicesView
          groupId={groupId}
          periodNumber={groupPeriod}
          invoiceDate={groupDate}
          invoiceType={tab}
        />
      </div>
    );
  }

  const cellsOf = (rows: InvoiceGroupRow[]) =>
    rows.map((row) => [
      <span className="whitespace-nowrap">{row.periodNumber || "——"}</span>,
      <StatusChip className="h-5 w-20" tone={groupStatus(row.status).tone}>
        {groupStatus(row.status).label}
      </StatusChip>,
      dateCell(row.invoiceDate),
      dateCell(row.fromDate),
      dateCell(row.toDate),
      dateCell(row.paymentDeadline),
      <span className="whitespace-nowrap">{row.count || "——"}</span>,
      <ActionIconButton
        label="مشاهده فاکتورها"
        onClick={() =>
          setParams((prev) => {
            const updated = new URLSearchParams(prev);
            updated.set("group", row.id);
            if (row.periodNumber > 0) updated.set("period", String(row.periodNumber));
            if (row.invoiceDate && row.invoiceDate !== "——") updated.set("date", row.invoiceDate);
            return updated;
          })
        }
      >
        <img alt="" aria-hidden className="size-[15px]" src={eyeIconUrl} />
      </ActionIconButton>,
    ]);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="w-full max-w-[320px]">
              <SegmentedTabs
                items={groupTabs}
                value={tab}
                onChange={(next) => {
                  setTab(next);
                  setPage(1);
                }}
              />
            </div>
            <Button
              className="h-9 shrink-0 rounded-full bg-(--dash-action) px-6 text-sm font-medium whitespace-nowrap text-white"
              type="button"
              onPress={() => setIssueOpen(true)}
            >
              صدور فاکتور
            </Button>
          </div>

          {paged.isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-10 text-label text-(--dash-muted)">
              <Spinner size="sm" />
              در حال دریافت گروه‌های فاکتور...
            </div>
          ) : paged.isError ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              {getErrorMessage(paged.error, "دریافت گروه‌های فاکتور انجام نشد")}
            </p>
          ) : list.total === 0 ? (
            <p className="rounded-2xl bg-(--dash-track) px-4 py-10 text-center text-label text-(--dash-muted)">
              گروه فاکتوری ثبت نشده است.
            </p>
          ) : (
            <>
              <div className="hidden flex-col gap-3 lg:flex">
                <DataTable
                  columns={[
                    "دوره",
                    "وضعیت",
                    "تاریخ صدور",
                    "صدور از",
                    "صدور تا",
                    "مهلت پرداخت",
                    "تعداد",
                    "عملیات",
                  ]}
                  headerDividers
                  minWidthClassName="min-w-[900px]"
                  rows={cellsOf(paged.rows)}
                />
                <div className="px-2">
                  <SimplePagination {...paged.pager} />
                </div>
              </div>
              <div className="flex flex-col gap-3 lg:hidden">
                {paged.allRows.map((row) => (
                  <GroupCard
                    key={row.id}
                    row={row}
                    onOpen={() =>
                      setParams((prev) => {
                        const updated = new URLSearchParams(prev);
                        updated.set("group", row.id);
                        if (row.periodNumber > 0) updated.set("period", String(row.periodNumber));
                        if (row.invoiceDate && row.invoiceDate !== "——") {
                          updated.set("date", row.invoiceDate);
                        }
                        return updated;
                      })
                    }
                  />
                ))}
                {paged.feed.hasMore && (
                  <FeedLoader
                    isLoading={paged.feed.isLoadingMore}
                    sentinelRef={paged.feed.sentinelRef}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </section>

      <IssueInvoiceDialog
        defaultInvoiceType={tab}
        isOpen={issueOpen}
        onOpenChange={setIssueOpen}
      />
    </div>
  );
}
