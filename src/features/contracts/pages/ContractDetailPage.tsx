import { useNavigate, useParams } from "react-router";
import { BackToListButton } from "@/shared/components/BackToListButton";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { CompaniesPanel } from "../components/CompaniesPanel";
import { ContractSummary } from "../components/ContractSummary";
import { ContractTabs } from "../components/ContractTabs";
import { InvoicesTable } from "../components/InvoicesTable";
import { LedgerTable } from "../components/LedgerTable";
import { WasteTable } from "../components/WasteTable";
import { WastewaterAlertsTable } from "../components/WastewaterAlertsTable";
import { WaterTable } from "../components/WaterTable";
import { useUrlPage, useUrlTab } from "@/shared/hooks/useUrlState";
import { useContractDetail, useInvoices, useLedger, useWaste, useWater, useWastewaterAlerts } from "../hooks/useContractDetail";
import { contractTabs } from "../data";

export function ContractDetailPage() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  // The tab and the page live in the URL, so Back from a company row lands on the same tab and page.
  const [tab, setTab] = useUrlTab("tab", contractTabs, "companies");
  const [page, setPage] = useUrlPage();
  const pagerControl = { page, setPage };

  const { contract, companies, landId, isLoading, isError, error } = useContractDetail(code);
  const ledger = useLedger(landId, tab === "ledger");
  const waste = useWaste(landId, tab === "waste", pagerControl);
  const water = useWater(landId, tab === "water", pagerControl);
  const wastewaterAlerts = useWastewaterAlerts(landId, tab === "wastewater-alerts", pagerControl);
  const invoices = useInvoices(landId, tab === "invoices", pagerControl);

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
        <ContractSummary contract={contract} />
        {/* The tab change already drops `?page` from the URL, so the new tab starts on page 1. */}
        <ContractTabs value={tab} onChange={setTab} />

        {tab === "companies" ? (
          <CompaniesPanel rows={companies} />
        ) : tab === "ledger" ? (
          <LedgerTable rows={ledger.rows} isLoading={ledger.isLoading} />
        ) : tab === "invoices" ? (
          <InvoicesTable
            isLoading={invoices.isLoading}
            mobileFooter={
              <FeedLoader isLoading={invoices.feed.isLoadingMore} sentinelRef={invoices.feed.sentinelRef} />
            }
            mobileRows={invoices.allRows}
            pager={invoices.pager}
            rows={invoices.rows}
          />
        ) : tab === "water" ? (
          <WaterTable
            contract={contract}
            isLoading={water.isLoading}
            mobileFooter={<FeedLoader isLoading={water.feed.isLoadingMore} sentinelRef={water.feed.sentinelRef} />}
            mobileRows={water.allRows}
            pager={water.pager}
            rows={water.rows}
          />
        ) : tab === "waste" ? (
          <WasteTable
            isLoading={waste.isLoading}
            mobileFooter={<FeedLoader isLoading={waste.feed.isLoadingMore} sentinelRef={waste.feed.sentinelRef} />}
            mobileRows={waste.allRows}
            pager={waste.pager}
            rows={waste.rows}
          />
        ) : (
          <WastewaterAlertsTable
            isLoading={wastewaterAlerts.isLoading}
            mobileFooter={
              <FeedLoader
                isLoading={wastewaterAlerts.feed.isLoadingMore}
                sentinelRef={wastewaterAlerts.feed.sentinelRef}
              />
            }
            mobileRows={wastewaterAlerts.allRows}
            pager={wastewaterAlerts.pager}
            rows={wastewaterAlerts.rows}
          />
        )}
      </div>
    </div>
  );
}
