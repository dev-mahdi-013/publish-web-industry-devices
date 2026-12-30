import { Button } from "@heroui/react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { BackToListButton } from "@/shared/components/BackToListButton";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { TableToolbar } from "@/shared/components/TableToolbar";
import type { TableFilterField } from "@/shared/components/TableFilterPanel";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { appRoleOf } from "@/shared/profile/roles";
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
import { useExportDownload } from "@/shared/hooks/useExportDownload";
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
import { exportWasteBills, exportWaterBills } from "@/features/fee/api/bills.api";
import { exportInvoices, type InvoiceSort } from "../api/invoice-groups.api";

const statusFilterOptions = [
  { id: "all", label: "همه" },
  { id: "registered", label: "ثبت شده" },
  { id: "approved", label: "تایید شده" },
  { id: "notApplied", label: "اعمال شده" },
];

const waterFilterOptions = [
  { id: "all", label: "همه" },
  { id: "registered", label: "ثبت شده" },
  { id: "approved", label: "تایید شده" },
  { id: "notApplied", label: "اعمال شده" },
  { id: "excess", label: "دارای مصرف مازاد" },
  { id: "broken", label: "کنتور خراب" },
  { id: "reset", label: "کنتور ریست شده" },
];

const invoiceFilterOptions = [
  { id: "all", label: "همه" },
  { id: "1", label: "پرداخت نشده" },
  { id: "2", label: "در حال تکمیل" },
  { id: "3", label: "پرداخت شده" },
];

const waterSortOptions = [
  { id: "1", label: "مصرف آب: زیاد به کم" },
  { id: "2", label: "مصرف آب: کم به زیاد" },
  { id: "3", label: "مصرف مازاد: زیاد به کم" },
  { id: "4", label: "مصرف مازاد: کم به زیاد" },
  { id: "7", label: "جدیدترین" },
  { id: "8", label: "قدیمی‌ترین" },
];

const wasteSortOptions = [
  { id: "1", label: "تعداد زباله: زیاد به کم" },
  { id: "2", label: "تعداد زباله: کم به زیاد" },
  { id: "3", label: "تعداد نخاله: زیاد به کم" },
  { id: "4", label: "تعداد نخاله: کم به زیاد" },
  { id: "7", label: "جدیدترین" },
  { id: "8", label: "قدیمی‌ترین" },
];

const invoiceSortOptions = [
  { id: "1", label: "مبلغ پرداخت شده: زیاد به کم" },
  { id: "2", label: "مبلغ پرداخت شده: کم به زیاد" },
  { id: "3", label: "مبلغ فاکتور: زیاد به کم" },
  { id: "4", label: "مبلغ فاکتور: کم به زیاد" },
  { id: "7", label: "جدیدترین" },
  { id: "8", label: "قدیمی‌ترین" },
];

const companiesSortOptions = [
  { id: "1", label: "تعداد پرسنل: زیاد به کم" },
  { id: "2", label: "تعداد پرسنل: کم به زیاد" },
];

const ledgerSortOptions = [
  { id: "1", label: "مبلغ: زیاد به کم" },
  { id: "2", label: "مبلغ: کم به زیاد" },
  { id: "3", label: "مبلغ تخصیصی: زیاد به کم" },
  { id: "4", label: "مبلغ تخصیصی: کم به زیاد" },
  { id: "5", label: "موجودی: زیاد به کم" },
  { id: "6", label: "موجودی: کم به زیاد" },
  { id: "7", label: "جدیدترین" },
  { id: "8", label: "قدیمی‌ترین" },
];

const paymentsSortOptions = [
  { id: "1", label: "مبلغ رسید: زیاد به کم" },
  { id: "2", label: "مبلغ رسید: کم به زیاد" },
  { id: "7", label: "جدیدترین" },
  { id: "8", label: "قدیمی‌ترین" },
];

const alertsSortOptions = [
  { id: "7", label: "جدیدترین" },
  { id: "8", label: "قدیمی‌ترین" },
];

function orderNumber(a: number | null | undefined, b: number | null | undefined, desc: boolean) {
  return ((a ?? 0) - (b ?? 0)) * (desc ? -1 : 1);
}

function orderText(a: string, b: string, desc: boolean, locale?: string) {
  return a.localeCompare(b, locale) * (desc ? -1 : 1);
}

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

const tabFilterLabels: Record<ContractTabId, string> = {
  companies: "وضعیت",
  ledger: "نوع تراکنش",
  payments: "وضعیت",
  invoices: "وضعیت",
  water: "وضعیت",
  waste: "وضعیت",
  "wastewater-alerts": "وضعیت",
};

const tabToolbarConfig: Record<
  ContractTabId,
  {
    filterOptions: { id: string; label: string }[];
    sortOptions?: { id: string; label: string }[];
    columnOptions: { index: number; label: string }[];
  }
> = {
  companies: {
    filterOptions: companiesFilterOptions,
    sortOptions: companiesSortOptions,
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
    sortOptions: ledgerSortOptions,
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
    sortOptions: paymentsSortOptions,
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
    sortOptions: invoiceSortOptions,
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
    filterOptions: waterFilterOptions,
    sortOptions: waterSortOptions,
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
    sortOptions: wasteSortOptions,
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
    sortOptions: alertsSortOptions,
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
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const roles = useSessionStore((state) => state.session?.user.roles);
  const activeRole = roles?.find((item) => item.id === activeRoleId) ?? roles?.[0];
  const isTownBoss = appRoleOf(activeRole) === "town-boss";
  const availableTabs = isFinancial
    ? contractTabs
    : contractTabs.filter((item) => item.id !== "payments");
  // The tab and the page live in the URL, so Back from a company row lands on the same tab and page.
  const [tab, setTab] = useUrlTab("tab", availableTabs, "companies");
  const [page, setPage] = useUrlPage();
  const pagerControl = { page, setPage };
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("");
  const [hiddenColumns, setHiddenColumns] = useState<Set<number>>(new Set());
  const exportFile = useExportDownload();

  const { contract, companies, land, landId, isLoading, isError, error } = useContractDetail(code);
  const [receiptRow, setReceiptRow] = useState<PayReceiptRow | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [transactionOpen, setTransactionOpen] = useState(false);
  const filterState =
    filter === "registered" ? 1 : filter === "approved" ? 2 : filter === "notApplied" ? 3 : undefined;
  const sortValue = sort ? Number(sort) : undefined;
  const waterOptions = {
    state: filterState,
    hasExcessWaterUsage: filter === "excess" ? true : undefined,
    meterIsBroken: filter === "broken" ? true : undefined,
    meterIsReset: filter === "reset" ? true : undefined,
    sort: sortValue,
  };
  const wasteOptions = { state: filterState, sort: sortValue };
  const invoiceStatusFilter =
    tab === "invoices" && filter !== "all" ? (Number(filter) as 1 | 2 | 3) : undefined;
  const invoiceOptions = {
    status: invoiceStatusFilter,
    sort: sortValue,
  };
  const ledger = useLedger(landId, tab === "ledger");
  const payments = usePayReceipts(landId, isFinancial && tab === "payments");
  const waste = useWaste(landId, tab === "waste", pagerControl, wasteOptions);
  const water = useWater(landId, tab === "water", pagerControl, waterOptions);
  const wastewaterAlerts = useWastewaterAlerts(landId, tab === "wastewater-alerts", pagerControl);
  const invoices = useInvoices(landId, tab === "invoices", pagerControl, invoiceOptions);

  const changeTab = (next: ContractTabId) => {
    setTab(next);
    setFilter("all");
    setSort("");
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
  const filterFields: readonly TableFilterField[] = [
    {
      id: "value",
      label: tabFilterLabels[tab],
      options: config.filterOptions.filter((option) => option.id !== "all"),
    },
  ];

  const activeFilter = filter;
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
  const matchWater = <T extends { status: string; excess: number; isBroken?: boolean; isReset?: boolean }>(
    row: T,
  ) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "registered" || activeFilter === "approved" || activeFilter === "notApplied") {
      return row.status === activeFilter;
    }
    if (activeFilter === "excess") return row.excess > 0;
    if (activeFilter === "broken") return Boolean(row.isBroken);
    if (activeFilter === "reset") return Boolean(row.isReset);
    return true;
  };
  const matchWaste = <T extends { status: string }>(row: T) =>
    activeFilter === "all" ||
    (activeFilter === "registered" || activeFilter === "approved" || activeFilter === "notApplied"
      ? row.status === activeFilter
      : true);
  const matchInvoice = <T extends { status: string }>(row: T) => {
    if (activeFilter === "all") return true;
    return (
      row.status ===
      (activeFilter === "1" ? "unpaid" : activeFilter === "2" ? "settling" : "settled")
    );
  };
  const filteredInvoices = invoices.rows.filter(matchInvoice);
  const filteredInvoiceFeed = invoices.allRows.filter(matchInvoice);
  const filteredWater = water.rows.filter(matchWater);
  const filteredWaterFeed = water.allRows.filter(matchWater);
  const filteredWaste = waste.rows.filter(matchWaste);
  const filteredWasteFeed = waste.allRows.filter(matchWaste);
  const filteredAlerts = wastewaterAlerts.rows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const filteredAlertFeed = wastewaterAlerts.allRows.filter(
    (row) => activeFilter === "all" || row.status === activeFilter,
  );
  const sortedCompanies = [...filteredCompanies].sort((a, b) => {
    if (sort === "1") return orderNumber(parseInt(a.personnel, 10), parseInt(b.personnel, 10), true);
    if (sort === "2") return orderNumber(parseInt(a.personnel, 10), parseInt(b.personnel, 10), false);
    return 0;
  });
  const sortedLedger = [...filteredLedger].sort((a, b) => {
    if (sort === "1") return orderNumber(a.amount, b.amount, true);
    if (sort === "2") return orderNumber(a.amount, b.amount, false);
    if (sort === "3") return orderNumber(a.allocated, b.allocated, true);
    if (sort === "4") return orderNumber(a.allocated, b.allocated, false);
    if (sort === "5") return orderNumber(a.balance, b.balance, true);
    if (sort === "6") return orderNumber(a.balance, b.balance, false);
    if (sort === "7") return orderText(a.date, b.date, true);
    if (sort === "8") return orderText(a.date, b.date, false);
    return 0;
  });
  const sortedPayments = [...filteredPayments].sort((a, b) => {
    if (sort === "1") return orderNumber(a.amount, b.amount, true);
    if (sort === "2") return orderNumber(a.amount, b.amount, false);
    if (sort === "7") return orderText(a.sentAt, b.sentAt, true);
    if (sort === "8") return orderText(a.sentAt, b.sentAt, false);
    return 0;
  });
  const sortAlerts = <T extends { date: string }>(rows: T[]) => {
    if (sort === "7") return [...rows].sort((a, b) => orderText(a.date, b.date, true));
    if (sort === "8") return [...rows].sort((a, b) => orderText(a.date, b.date, false));
    return rows;
  };
  const sortWater = <T extends { consumption: number; excess: number; date: string; time: string }>(
    rows: T[],
  ) => {
    if (sort === "1") return [...rows].sort((a, b) => orderNumber(a.consumption, b.consumption, true));
    if (sort === "2") return [...rows].sort((a, b) => orderNumber(a.consumption, b.consumption, false));
    if (sort === "3") return [...rows].sort((a, b) => orderNumber(a.excess, b.excess, true));
    if (sort === "4") return [...rows].sort((a, b) => orderNumber(a.excess, b.excess, false));
    if (sort === "7") return [...rows].sort((a, b) => orderText(`${a.date} ${a.time}`, `${b.date} ${b.time}`, true));
    if (sort === "8") return [...rows].sort((a, b) => orderText(`${a.date} ${a.time}`, `${b.date} ${b.time}`, false));
    return rows;
  };
  const sortWaste = <T extends { wasteCount: number; debrisCount: number; date: string }>(rows: T[]) => {
    if (sort === "1") return [...rows].sort((a, b) => orderNumber(a.wasteCount, b.wasteCount, true));
    if (sort === "2") return [...rows].sort((a, b) => orderNumber(a.wasteCount, b.wasteCount, false));
    if (sort === "3") return [...rows].sort((a, b) => orderNumber(a.debrisCount, b.debrisCount, true));
    if (sort === "4") return [...rows].sort((a, b) => orderNumber(a.debrisCount, b.debrisCount, false));
    if (sort === "7") return [...rows].sort((a, b) => orderText(a.date, b.date, true));
    if (sort === "8") return [...rows].sort((a, b) => orderText(a.date, b.date, false));
    return rows;
  };
  const sortInvoiceRows = <T extends { paid: number; amount: number; createdAt: string }>(rows: T[]) => {
    if (sort === "1") return [...rows].sort((a, b) => orderNumber(a.paid, b.paid, true));
    if (sort === "2") return [...rows].sort((a, b) => orderNumber(a.paid, b.paid, false));
    if (sort === "3") return [...rows].sort((a, b) => orderNumber(a.amount, b.amount, true));
    if (sort === "4") return [...rows].sort((a, b) => orderNumber(a.amount, b.amount, false));
    if (sort === "7") return [...rows].sort((a, b) => orderText(a.createdAt, b.createdAt, true));
    if (sort === "8") return [...rows].sort((a, b) => orderText(a.createdAt, b.createdAt, false));
    return rows;
  };
  const sortedInvoices = isFinancial ? filteredInvoices : sortInvoiceRows(filteredInvoices);
  const sortedInvoiceFeed = isFinancial ? filteredInvoiceFeed : sortInvoiceRows(filteredInvoiceFeed);
  const sortedWater = isFinancial ? filteredWater : sortWater(filteredWater);
  const sortedWaterFeed = isFinancial ? filteredWaterFeed : sortWater(filteredWaterFeed);
  const sortedWaste = isFinancial ? filteredWaste : sortWaste(filteredWaste);
  const sortedWasteFeed = isFinancial ? filteredWasteFeed : sortWaste(filteredWasteFeed);
  const sortedAlerts = sortAlerts(filteredAlerts);
  const sortedAlertFeed = sortAlerts(filteredAlertFeed);
  const hidden = hiddenColumns;
  const canDownload = tab === "water" || tab === "waste" || tab === "invoices";
  const invoicesDisabledForTownBoss = isTownBoss && tab === "invoices";
  const isToolbarDisabled = !canDownload || invoicesDisabledForTownBoss;

  const downloadContractTable = () => {
    if (!landId) return;
    if (tab === "water") {
      void exportFile.download(
        () =>
          exportWaterBills({
            landId,
            state: filterState,
            sort: sortValue,
            financial: isFinancial,
            filters: {
              hasExcessWaterUsage: filter === "excess" ? true : undefined,
              meterIsBroken: filter === "broken" ? true : undefined,
              meterIsReset: filter === "reset" ? true : undefined,
            },
          }),
        `water_sewage_${code}.xlsx`,
      );
      return;
    }
    if (tab === "waste") {
      void exportFile.download(
        () => exportWasteBills({ landId, state: filterState, sort: sortValue, financial: isFinancial }),
        `garbage_waste_${code}.xlsx`,
      );
      return;
    }
    void exportFile.download(
      () =>
        exportInvoices({
          landId,
          sort: sortValue as InvoiceSort | undefined,
          financial: isFinancial,
          status: invoiceStatusFilter,
        }),
      `invoices_${code}.xlsx`,
    );
  };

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
            <ContractTabs items={availableTabs} value={tab} onChange={changeTab} />
          </div>
          <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
            <TableToolbar
              columnOptions={config.columnOptions}
              filter={filter}
              filterFields={filterFields}
              filterOptions={config.filterOptions}
              filterValues={{ value: filter === "all" ? "" : filter }}
              hiddenColumns={hiddenColumns}
              isDisabled={isToolbarDisabled}
              isDownloading={exportFile.isDownloading}
              onApplyFilters={(next) => {
                setFilter(next.value || "all");
                setPage(1);
              }}
              onClearFilters={() => {
                setFilter("all");
                setPage(1);
              }}
              onDownload={canDownload && !invoicesDisabledForTownBoss ? downloadContractTable : undefined}
              onFilterChange={(next) => {
                setFilter(next);
                setPage(1);
              }}
              onSortChange={(next) => {
                setSort(next);
                setPage(1);
              }}
              onToggleColumn={toggleColumn}
              sort={sort}
              sortOptions={config.sortOptions}
            />
          </div>
        </div>

        {tab === "companies" ? (
          <CompaniesPanel hiddenColumns={hidden} rows={sortedCompanies} />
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
            rows={sortedLedger}
          />
        ) : tab === "payments" ? (
          <PaymentsTable
            hiddenColumns={hidden}
            isLoading={payments.isLoading}
            rows={sortedPayments}
            onViewReceipt={setReceiptRow}
          />
        ) : tab === "invoices" ? (
          <InvoicesTable
            hiddenColumns={hidden}
            isLoading={invoices.isLoading}
            mobileFooter={
              <FeedLoader isLoading={invoices.feed.isLoadingMore} sentinelRef={invoices.feed.sentinelRef} />
            }
            mobileRows={sortedInvoiceFeed}
            pager={invoices.pager}
            rows={sortedInvoices}
          />
        ) : tab === "water" ? (
          <WaterTable
            contract={contract}
            hiddenColumns={hidden}
            isLoading={water.isLoading}
            mobileFooter={<FeedLoader isLoading={water.feed.isLoadingMore} sentinelRef={water.feed.sentinelRef} />}
            mobileRows={sortedWaterFeed}
            pager={water.pager}
            rows={sortedWater}
          />
        ) : tab === "waste" ? (
          <WasteTable
            hiddenColumns={hidden}
            isLoading={waste.isLoading}
            mobileFooter={<FeedLoader isLoading={waste.feed.isLoadingMore} sentinelRef={waste.feed.sentinelRef} />}
            mobileRows={sortedWasteFeed}
            pager={waste.pager}
            rows={sortedWaste}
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
            mobileRows={sortedAlertFeed}
            pager={wastewaterAlerts.pager}
            rows={sortedAlerts}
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
