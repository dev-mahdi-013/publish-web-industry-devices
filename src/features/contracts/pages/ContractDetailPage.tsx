import { Button } from "@heroui/react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { BackToListButton } from "@/shared/components/BackToListButton";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { TableToolbar } from "@/shared/components/TableToolbar";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { CompaniesPanel } from "../components/CompaniesPanel";
import { ContractManageDialog } from "../components/ContractManageDialog";
import { CreateTransactionDialog } from "../components/CreateTransactionDialog";
import { ContractSummary } from "../components/ContractSummary";
import { ContractTabs } from "../components/ContractTabs";
import { InvoicesTable } from "../components/InvoicesTable";
import { PaymentsTable, PayReceiptDialog } from "../components/PaymentsTable";
import { LedgerTable } from "../components/LedgerTable";
import { WasteTable } from "../components/WasteTable";
import { WastewaterAlertsTable } from "../components/WastewaterAlertsTable";
import { WaterTable } from "../components/WaterTable";
import { useUrlPage, useUrlTab } from "@/shared/hooks/useUrlState";
import {
  useContractDetail,
  useInvoices,
  useLedger,
  usePayReceipts,
  useWaste,
  useWater,
  useWastewaterAlerts,
} from "../hooks/useContractDetail";
import { contractTabs, type ContractTabId, type PayReceiptRow } from "../data";

const statusFilterOptions = [
  { id: "all", label: "همه" },
  { id: "registered", label: "ثبت شده" },
  { id: "approved", label: "تایید شده" },
  { id: "notApplied", label: "اعمال شده" },
];

const invoiceFilterOptions = [
  { id: "all", label: "همه" },
  { id: "settling", label: "در حال تکمیل" },
  { id: "settled", label: "تسویه" },
  { id: "unpaid", label: "عدم پرداخت" },
];

const ledgerFilterOptions = [
  { id: "all", label: "همه" },
  { id: "in", label: "واریز" },
  { id: "out", label: "برداشت" },
];

const companiesFilterOptions = [
  { id: "all", label: "همه" },
  { id: "owner", label: "مالک" },
  { id: "tenant", label: "مستاجر" },
];

const paymentsFilterOptions = [
  { id: "all", label: "همه" },
  { id: "pending", label: "در انتظار تایید" },
  { id: "approved", label: "تایید شده" },
  { id: "rejected", label: "رد شده" },
];

const tabToolbarConfig: Record<
  ContractTabId,
  {
    filterOptions: { id: string; label: string }[];
    columnOptions: { index: number; label: string }[];
  }
> = {
  companies: {
    filterOptions: companiesFilterOptions,
    columnOptions: [
      { index: 0, label: "نام شرکت" },
      { index: 1, label: "مدیرعامل" },
      { index: 2, label: "کاربری" },
      { index: 3, label: "پرسنل" },
      { index: 4, label: "نوع" },
      { index: 5, label: "شناسه / کد ملی" },
      { index: 6, label: "وضعیت" },
    ],
  },
  ledger: {
    filterOptions: ledgerFilterOptions,
    columnOptions: [
      { index: 0, label: "مبلغ" },
      { index: 1, label: "منشأ" },
      { index: 2, label: "توضیحات" },
      { index: 3, label: "مبلغ تخصیصی" },
      { index: 4, label: "تاریخ" },
      { index: 5, label: "موجودی" },
    ],
  },
  payments: {
    filterOptions: paymentsFilterOptions,
    columnOptions: [
      { index: 0, label: "شماره تراکنش" },
      { index: 1, label: "وضعیت" },
      { index: 2, label: "مبلغ رسید تایید شده" },
      { index: 3, label: "تاریخ ارسال" },
      { index: 4, label: "تاریخ تایید شده" },
    ],
  },
  invoices: {
    filterOptions: invoiceFilterOptions,
    columnOptions: [
      { index: 0, label: "بابت" },
      { index: 1, label: "مبلغ فاکتور" },
      { index: 2, label: "مبلغ پرداخت شده" },
      { index: 3, label: "وضعیت" },
      { index: 4, label: "تاریخ تسویه" },
      { index: 5, label: "دوره" },
      { index: 6, label: "تاریخ ایجاد" },
      { index: 7, label: "تعداد پرداختی" },
    ],
  },
  water: {
    filterOptions: statusFilterOptions,
    columnOptions: [
      { index: 0, label: "کارکرد قبلی" },
      { index: 1, label: "کارکرد فعلی" },
      { index: 2, label: "مصرف آب" },
      { index: 3, label: "مصرف مازاد" },
      { index: 4, label: "توسط" },
      { index: 5, label: "وضعیت" },
      { index: 6, label: "اخطار" },
      { index: 7, label: "ایجاد" },
    ],
  },
  waste: {
    filterOptions: statusFilterOptions,
    columnOptions: [
      { index: 0, label: "تعداد زباله" },
      { index: 1, label: "تعداد نخاله" },
      { index: 2, label: "هزینه زباله" },
      { index: 3, label: "هزینه نخاله" },
      { index: 4, label: "وضعیت" },
      { index: 5, label: "تاریخ" },
    ],
  },
  "wastewater-alerts": {
    filterOptions: statusFilterOptions,
    columnOptions: [
      { index: 0, label: "نام مأمور ثبت کننده" },
      { index: 1, label: "توضیحات" },
      { index: 2, label: "وضعیت" },
      { index: 3, label: "تاریخ" },
    ],
  },
};

export function ContractDetailPage() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const isFinancial = useIsFinancialAgent();
  const availableTabs = isFinancial
    ? contractTabs
    : contractTabs.filter((item) => item.id !== "payments");
  // The tab and the page live in the URL, so Back from a company row lands on the same tab and page.
  const [tab, setTab] = useUrlTab("tab", availableTabs, "companies");
  const [page, setPage] = useUrlPage();
  const pagerControl = { page, setPage };
  const [filter, setFilter] = useState("all");
  const [hiddenColumns, setHiddenColumns] = useState<Set<number>>(new Set());

  const { contract, companies, land, landId, isLoading, isError, error } = useContractDetail(code);
  const [receiptRow, setReceiptRow] = useState<PayReceiptRow | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [transactionOpen, setTransactionOpen] = useState(false);
  const ledger = useLedger(landId, tab === "ledger");
  const payments = usePayReceipts(landId, isFinancial && tab === "payments");
  const waste = useWaste(landId, tab === "waste", pagerControl);
  const water = useWater(landId, tab === "water", pagerControl);
  const wastewaterAlerts = useWastewaterAlerts(landId, tab === "wastewater-alerts", pagerControl);
  const invoices = useInvoices(landId, tab === "invoices", pagerControl);

  const changeTab = (next: ContractTabId) => {
    setTab(next);
    setFilter("all");
    setHiddenColumns(new Set());
    setReceiptRow(null);
  };

  const toggleColumn = (index: number) => {
    setHiddenColumns((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const config = tabToolbarConfig[tab];

  const activeFilter = isFinancial ? filter : "all";
  const filteredCompanies =
    activeFilter === "all"
      ? companies
      : companies.filter((row) =>
          activeFilter === "owner" ? row.status?.label === "مالک" : row.status?.label === "مستاجر",
        );
  const filteredLedger = ledger.rows.filter(
    (row) => activeFilter === "all" || row.direction === activeFilter,
  );
  const filteredPayments = payments.rows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const filteredInvoices = invoices.rows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const filteredInvoiceFeed = invoices.allRows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const filteredWater = water.rows.filter((row) => activeFilter === "all" || row.status === activeFilter);
  const filteredWaterFeed = water.allRows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const filteredWaste = waste.rows.filter((row) => activeFilter === "all" || row.status === activeFilter);
  const filteredWasteFeed = waste.allRows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const filteredAlerts = wastewaterAlerts.rows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const filteredAlertFeed = wastewaterAlerts.allRows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const hidden = isFinancial ? hiddenColumns : undefined;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-body font-bold text-(--dash-ink)">لیست قراردادها</h1>
          <BackToListButton onClick={() => navigate("/financial")} />
        </header>
        <div className="flex flex-col gap-5 rounded-[26px] bg-(--dash-panel-surface) p-3 lg:p-5">
          <p className="text-sm text-(--dash-muted)">در حال بارگذاری...</p>
        </div>
      </div>
    );
  }

  if (isError || !contract) {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-body font-bold text-(--dash-ink)">لیست قراردادها</h1>
          <BackToListButton onClick={() => navigate("/financial")} />
        </header>
        <div className="flex flex-col gap-5 rounded-[26px] bg-(--dash-panel-surface) p-3 lg:p-5">
          <p className="text-sm text-(--dash-danger)">
            {error instanceof Error ? error.message : "قرارداد پیدا نشد"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-body font-bold text-(--dash-ink)">لیست قراردادها</h1>
        <BackToListButton onClick={() => navigate("/financial")} />
      </header>

      {/* Everything below the page header lives in one grey panel; the table keeps its own white card. */}
      <div className="flex flex-col gap-5 rounded-[26px] bg-(--dash-panel-surface) p-3 lg:p-5">
        <ContractSummary
          contract={contract}
          isFinancial={isFinancial}
          onManage={() => setManageOpen(true)}
        />
        {/* The tab change already drops `?page` from the URL, so the new tab starts on page 1. */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="min-w-0 flex-1">
            <ContractTabs value={tab} onChange={changeTab} />
          </div>
          {isFinancial && (
            <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
              <TableToolbar
                columnOptions={config.columnOptions}
                filter={filter}
                filterOptions={config.filterOptions}
                hiddenColumns={hiddenColumns}
                onClear={() => {
                  setFilter("all");
                  setHiddenColumns(new Set());
                }}
                onFilterChange={setFilter}
                onToggleColumn={toggleColumn}
              />
            </div>
          )}
        </div>

        {tab === "companies" ? (
          <CompaniesPanel hiddenColumns={hidden} rows={filteredCompanies} />
        ) : tab === "ledger" ? (
          <LedgerTable
            headerAction={
              isFinancial ? (
                <Button
                  className="h-8 rounded-[16px] bg-(--dash-action) px-4 text-xs font-medium text-white"
                  type="button"
                  onPress={() => setTransactionOpen(true)}
                >
                  ایجاد تراکنش
                </Button>
              ) : null
            }
            hiddenColumns={hidden}
            isLoading={ledger.isLoading}
            rows={filteredLedger}
          />
        ) : tab === "payments" ? (
          <PaymentsTable
            hiddenColumns={hidden}
            isLoading={payments.isLoading}
            rows={filteredPayments}
            onViewReceipt={setReceiptRow}
          />
        ) : tab === "invoices" ? (
          <InvoicesTable
            hiddenColumns={hidden}
            isLoading={invoices.isLoading}
            mobileFooter={
              <FeedLoader isLoading={invoices.feed.isLoadingMore} sentinelRef={invoices.feed.sentinelRef} />
            }
            mobileRows={filteredInvoiceFeed}
            pager={invoices.pager}
            rows={filteredInvoices}
          />
        ) : tab === "water" ? (
          <WaterTable
            contract={contract}
            hiddenColumns={hidden}
            isLoading={water.isLoading}
            mobileFooter={<FeedLoader isLoading={water.feed.isLoadingMore} sentinelRef={water.feed.sentinelRef} />}
            mobileRows={filteredWaterFeed}
            pager={water.pager}
            rows={filteredWater}
          />
        ) : tab === "waste" ? (
          <WasteTable
            hiddenColumns={hidden}
            isLoading={waste.isLoading}
            mobileFooter={<FeedLoader isLoading={waste.feed.isLoadingMore} sentinelRef={waste.feed.sentinelRef} />}
            mobileRows={filteredWasteFeed}
            pager={waste.pager}
            rows={filteredWaste}
          />
        ) : (
          <WastewaterAlertsTable
            hiddenColumns={hidden}
            isLoading={wastewaterAlerts.isLoading}
            mobileFooter={
              <FeedLoader
                isLoading={wastewaterAlerts.feed.isLoadingMore}
                sentinelRef={wastewaterAlerts.feed.sentinelRef}
              />
            }
            mobileRows={filteredAlertFeed}
            pager={wastewaterAlerts.pager}
            rows={filteredAlerts}
          />
        )}
      </div>

      {isFinancial && (
        <PayReceiptDialog
          row={receiptRow}
          onOpenChange={(isOpen) => {
            if (!isOpen) setReceiptRow(null);
          }}
        />
      )}

      {isFinancial && (
        <ContractManageDialog
          contract={contract}
          isOpen={manageOpen}
          land={land}
          onOpenChange={setManageOpen}
        />
      )}

      {isFinancial && (
        <CreateTransactionDialog
          contractCode={code}
          isOpen={transactionOpen}
          landId={landId}
          onOpenChange={setTransactionOpen}
        />
      )}
    </div>
  );
}
