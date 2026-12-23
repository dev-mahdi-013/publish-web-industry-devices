import { useEffect, useState } from "react";
import { formatAmount } from "@/features/contracts/data";
import {
  calculateWaterSewagePreview,
  type WaterSewagePreview,
} from "@/shared/vendor/hhis_wasm_utils";

export const SHOW_WATER_SEWAGE_COST_PREVIEW = false;

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="text-sm text-(--dash-muted)">{label}</span>
      <span className="text-sm font-medium text-(--dash-ink)">{value}</span>
    </div>
  );
}

export function WaterSewageCostPreview({
  enabled,
  waterUsage,
  permittedWaterUsage,
  branchSize,
  personsCount,
  landMeterage,
  warnCount,
}: {
  enabled: boolean;
  waterUsage: number;
  permittedWaterUsage: number;
  branchSize: number;
  personsCount: number;
  landMeterage: number;
  warnCount: number;
}) {
  const [result, setResult] = useState<WaterSewagePreview | null>(null);
  const active = enabled && waterUsage > 0 && branchSize > 0;

  useEffect(() => {
    if (!active) {
      setResult(null);
      return;
    }
    let cancelled = false;
    void calculateWaterSewagePreview({
      waterUsage,
      permittedWaterUsage,
      branchSize,
      personsCount,
      landMeterage,
      warnCount,
    })
      .then((next) => {
        if (!cancelled) setResult(next);
      })
      .catch(() => {
        if (!cancelled) setResult(null);
      });
    return () => {
      cancelled = true;
    };
  }, [active, waterUsage, permittedWaterUsage, branchSize, personsCount, landMeterage, warnCount]);

  if (!SHOW_WATER_SEWAGE_COST_PREVIEW || !result) return null;

  const rial = (amount: number) => `${formatAmount(amount)} ریال`;

  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-1 text-sm font-medium text-(--dash-ink)">
        <span className="size-[7px] rounded-full bg-(--dash-section-dot)" />
        پیش‌نمایش هزینه‌ها
      </h3>
      <div className="divide-y divide-white overflow-hidden rounded-[14px] bg-(--dash-track) [&>*+*]:border-t [&>*+*]:border-white">
        <PreviewRow
          label="مصرف آب"
          value={`${formatAmount(result.waterUsage)} متر مکعب${
            result.excessWaterUsage > 0
              ? ` (مازاد ${formatAmount(result.excessWaterUsage)})`
              : ""
          }`}
        />
        <PreviewRow label="آبونمان" value={rial(result.ourSub)} />
        <PreviewRow label="هزینه مصرف آب" value={rial(result.waterUsageCost)} />
        <PreviewRow label="هزینه مازاد مصرف آب" value={rial(result.excessWaterUsageCost)} />
        <PreviewRow label="هزینه دفع پساب انسانی" value={rial(result.humanWasteCost)} />
        <PreviewRow label="هزینه دفع پساب صنعتی" value={rial(result.industrialWasteCost)} />
        <PreviewRow label="جریمه آلایندگی" value={rial(result.pollutionFines)} />
        <PreviewRow label="هزینه دفع فاضلاب" value={rial(result.sewageFinalCost)} />
        <PreviewRow label="مالیات و عوارض ارزش افزوده" value={rial(result.tax)} />
        <PreviewRow
          label="جمع نهایی آب و فاضلاب"
          value={rial(result.waterSewageFinalCost + result.tax)}
        />
      </div>
      <p className="text-xs text-(--dash-muted)">
        مبلغ تقریبی است؛ مبلغ نهایی پس از ثبت توسط سرور محاسبه می‌شود.
      </p>
    </section>
  );
}
