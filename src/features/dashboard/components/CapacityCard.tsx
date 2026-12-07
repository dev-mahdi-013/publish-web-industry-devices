import { useBillsSummary } from "../hooks/useDashboardOverview";
import { AlertsCard } from "./AlertsCard";
import { DashboardCard } from "./DashboardCard";

const format = (value: number) => Math.round(value).toLocaleString("en-US");

export function CapacityCard() {
  const { summary } = useBillsSummary();

  // The bar fills with the excess part of the water used in the town.
  const waterUsage = summary?.waterUsage ?? 0;
  const waterExcess = summary?.waterExcess ?? 0;
  const waterPercent = waterUsage ? Math.round((waterExcess / waterUsage) * 100) : 0;
  const landsCount = summary?.landsCount ?? 0;
  const landsExtra = summary?.landsExtraWaterUsageCount ?? 0;
  const landsPercent = landsCount ? Math.round((landsExtra / landsCount) * 100) : 0;

  const rows = [
    {
      right: `${format(waterExcess)}/${format(waterUsage)} متر مکعب`,
      left: `${format(waterUsage)} متر مکعب`,
      percent: waterPercent,
    },
    {
      right: `${format(landsCount)} واحد صنعتی`,
      left: `${format(landsExtra)} واحد صنعتی`,
      percent: landsPercent,
    },
  ];

  return (
    <DashboardCard className="h-full">
      <div className="flex h-full flex-col gap-6 lg:flex-row lg:items-center lg:gap-5">
        <div className="w-full shrink-0 lg:w-[290px]">
          <AlertsCard />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-10">
          {rows.map((row) => (
            <div key={row.right}>
              <div className="relative h-3.5 w-full rounded-full bg-(--dash-accent-track)">
                <div
                  className="absolute inset-y-0 end-0 rounded-full bg-(--dash-accent)"
                  style={{ width: `${row.percent}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-(--dash-muted) font-bold">
                <span>{row.right}</span>
                <span>{row.left}</span>
              </div>
            </div>
          ))}

          <div className="flex items-center justify-center gap-6 text-xs text-(--dash-muted) mt-2">
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-6 rounded-full bg-(--dash-accent)" />
              کل
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-6 rounded-full bg-(--dash-highlight)" />
              مصرف غیرمجاز
            </span>
          </div>
        </div>
      </div>
    </DashboardCard>
  );
}
