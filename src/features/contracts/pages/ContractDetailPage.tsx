import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { BackToListButton } from "@/shared/components/BackToListButton";
import { CompaniesPanel } from "../components/CompaniesPanel";
import { ContractSummary } from "../components/ContractSummary";
import { ContractTabs } from "../components/ContractTabs";
import { InvoicesTable } from "../components/InvoicesTable";
import { LedgerTable } from "../components/LedgerTable";
import { WasteTable } from "../components/WasteTable";
import { WastewaterAlertsTable } from "../components/WastewaterAlertsTable";
import { WaterTable } from "../components/WaterTable";
import { useCompanies, useContractDetail, useInvoices, useLedger, useWaste, useWater, useWastewaterAlerts } from "../hooks/useContractDetail";
import { type ContractTabId } from "../data";

export function ContractDetailPage() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<ContractTabId>("ledger");

  const { contract, landId, isLoading, isError, error } = useContractDetail(code);
  const ledger = useLedger(landId, tab === "ledger");
  const waste = useWaste(landId, tab === "waste");
  const water = useWater(landId, tab === "water");
  const wastewaterAlerts = useWastewaterAlerts(landId, tab === "wastewater-alerts");
  const invoices = useInvoices(landId, tab === "invoices");
  const companies = useCompanies(landId, tab === "companies");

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
        <ContractTabs value={tab} onChange={setTab} />

        {tab === "companies" ? (
          <CompaniesPanel rows={companies.rows} isLoading={companies.isLoading} />
        ) : tab === "ledger" ? (
          <LedgerTable rows={ledger.rows} isLoading={ledger.isLoading} />
        ) : tab === "invoices" ? (
          <InvoicesTable rows={invoices.rows} isLoading={invoices.isLoading} />
        ) : tab === "water" ? (
          <WaterTable rows={water.rows} isLoading={water.isLoading} contract={contract} />
        ) : tab === "waste" ? (
          <WasteTable rows={waste.rows} isLoading={waste.isLoading} />
        ) : (
          <WastewaterAlertsTable rows={wastewaterAlerts.rows} isLoading={wastewaterAlerts.isLoading} />
        )}
      </div>
    </div>
  );
}
