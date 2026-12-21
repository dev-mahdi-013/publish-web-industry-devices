import type { ReactNode } from "react";
import type { TechnicalLandRow } from "../api/technical-lands.api";
import { BranchSizeChip } from "./TechnicalLandsTable";

function SummaryField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="text-caption text-(--dash-muted)">{label}</span>
      <div className="min-w-0 max-w-full truncate text-base font-medium text-(--dash-ink) min-[1200px]:text-lg">
        {children}
      </div>
    </div>
  );
}

export function TechnicalLandSummary({ land }: { land: TechnicalLandRow }) {
  return (
    <section className="rounded-[20px] border border-(--dash-border) bg-white p-4 min-[1200px]:p-5">
      <div className="grid grid-cols-2 items-start gap-4 min-[1200px]:grid-cols-4 min-[1200px]:gap-5">
        <SummaryField label="کد تفصیلی">
          <span dir="ltr">{land.code}</span>
        </SummaryField>
        <SummaryField label="متراژ زمین">{land.meterage}</SummaryField>
        <SummaryField label="نام مالک / شرکت">{land.owner}</SummaryField>
        <div className="flex flex-col items-start gap-2">
          <span className="text-caption text-(--dash-muted)">سایزهای انشعاب</span>
          {land.branches.length === 0 ? (
            <span className="text-base font-medium text-(--dash-ink)">——</span>
          ) : (
            <div className="flex w-full max-w-full flex-1 items-center overflow-x-auto overflow-y-hidden pb-1">
              <div className="flex w-max flex-nowrap items-center gap-1.5">
                {land.branches.map((branch) => (
                  <BranchSizeChip key={branch.id} size={branch.size} usage={branch.usage} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
