import { Spinner } from "@heroui/react";
import { useNavigate, useParams } from "react-router";
import { getErrorMessage } from "@/lib/http";
import { BackToListButton } from "@/shared/components/BackToListButton";
import { FeedLoader } from "@/shared/components/MobileFeed";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { useUrlPage, useUrlTab } from "@/shared/hooks/useUrlState";
import { TechnicalLandSummary } from "../components/TechnicalLandSummary";
import {
  TechnicalWarnsTable,
  TechnicalWasteTable,
  TechnicalWaterTable,
} from "../components/TechnicalLandTables";
import {
  useTechnicalLand,
  useTechnicalLandWarns,
  useTechnicalLandWaste,
  useTechnicalLandWater,
} from "../hooks/useTechnicalLands";

const technicalLandTabs = [
  { id: "water", label: "آب و فاضلاب" },
  { id: "waste", label: "زباله و نخاله" },
  { id: "warns", label: "اخطارهای فاضلاب" },
] as const;

function PageHeader({ onBack }: { onBack: () => void }) {
  return (
    <header className="flex items-center justify-between gap-3">
      <h1 className="flex items-center gap-2 text-body font-medium text-(--dash-ink)">
        <span className="size-2 rounded-full bg-(--dash-muted-faint)" />
        لیست واحدهای صنعتی
      </h1>
      <BackToListButton onClick={onBack} />
    </header>
  );
}

export function TechnicalLandPage() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useUrlTab("tab", technicalLandTabs, "water");
  const [page, setPage] = useUrlPage();
  const pagerControl = { page, setPage };

  const { land, isLoading, isError, error } = useTechnicalLand(code);
  const landId = land?.id ?? null;
  const water = useTechnicalLandWater(landId, tab === "water", pagerControl);
  const waste = useTechnicalLandWaste(landId, tab === "waste", pagerControl);
  const warns = useTechnicalLandWarns(landId, tab === "warns", pagerControl);
  const goBack = () => navigate("/industrial-units");

  if (isLoading) {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <PageHeader onBack={goBack} />
        <div className="flex items-center justify-center gap-2 rounded-[26px] bg-(--dash-panel-surface) px-4 py-10 text-label text-(--dash-muted)">
          <Spinner size="sm" />
          در حال دریافت واحد صنعتی...
        </div>
      </div>
    );
  }

  if (isError || !land) {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <PageHeader onBack={goBack} />
        <p className="rounded-[26px] bg-(--dash-panel-surface) px-4 py-10 text-center text-label text-(--dash-muted)">
          {getErrorMessage(error, "واحد صنعتی پیدا نشد")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      <PageHeader onBack={goBack} />

      <div className="flex flex-col gap-5 rounded-[26px] bg-(--dash-panel-surface) p-3 lg:p-5">
        <TechnicalLandSummary land={land} />
        <SegmentedTabs items={technicalLandTabs} value={tab} onChange={setTab} />

        {tab === "water" ? (
          <TechnicalWaterTable
            isLoading={water.isLoading}
            land={land}
            mobileFooter={
              <FeedLoader isLoading={water.feed.isLoadingMore} sentinelRef={water.feed.sentinelRef} />
            }
            mobileRows={water.allRows}
            pager={water.pager}
            rows={water.rows}
          />
        ) : tab === "waste" ? (
          <TechnicalWasteTable
            isLoading={waste.isLoading}
            mobileFooter={
              <FeedLoader isLoading={waste.feed.isLoadingMore} sentinelRef={waste.feed.sentinelRef} />
            }
            mobileRows={waste.allRows}
            pager={waste.pager}
            rows={waste.rows}
          />
        ) : (
          <TechnicalWarnsTable
            isLoading={warns.isLoading}
            mobileFooter={
              <FeedLoader isLoading={warns.feed.isLoadingMore} sentinelRef={warns.feed.sentinelRef} />
            }
            mobileRows={warns.allRows}
            pager={warns.pager}
            rows={warns.rows}
          />
        )}
      </div>
    </div>
  );
}
