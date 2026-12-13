import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from "recharts";
import { useBillsSummary } from "../hooks/useDashboardOverview";
import { DashboardCard } from "./DashboardCard";

// Recharts reads these as a share of the chart's max radius (half its shortest side).
const RING_INNER = "74%";
const RING_OUTER = "100%";

// A value under a billion keeps its size in the unit that still shows a digit.
const billions = (value: number) => {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)} میلیارد`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} میلیون`;
  return `${Math.round(value).toLocaleString("en-US")}`;
};
const amount = (value: number) => Math.round(value).toLocaleString("en-US");

export function MonthlyShareCard() {
  const { summary } = useBillsSummary();

  const waterCost = summary?.waterSewageCost ?? 0;
  const subscriptionCost = summary?.monthlySubscriptionCost ?? 0;
  const total = waterCost + subscriptionCost;

  // Each ring stops where its own share of the total ends, clockwise from 12 o'clock.
  const waterShare = total ? (waterCost / total) * 100 : 0;
  const subscriptionShare = total ? (subscriptionCost / total) * 100 : 0;
  const waterEndAngle = 90 - waterShare * 3.6;

  const water = [{ name: "water", value: waterShare, fill: "var(--dash-accent)" }];
  const subscription = [{ name: "subscription", value: subscriptionShare, fill: "var(--dash-highlight)" }];

  return (
    <DashboardCard className="h-full" title="ماهانه">
      <div className="flex flex-wrap items-center justify-start gap-6 py-1">
        <div className="relative order-1 aspect-square w-[150px] shrink-0 sm:w-[200px] xl:w-[220px] 2xl:w-[264px]">
          <div className="absolute inset-0">
            <ResponsiveContainer height="100%" width="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                data={water}
                endAngle={-270}
                innerRadius={RING_INNER}
                outerRadius={RING_OUTER}
                startAngle={90}
              >
                <PolarAngleAxis angleAxisId={0} domain={[0, 100]} tick={false} type="number" />
                <RadialBar
                  background={{ fill: "var(--dash-track-soft)" }}
                  cornerRadius={0}
                  dataKey="value"
                  isAnimationActive={false}
                />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>

          <div className="absolute inset-0">
            <ResponsiveContainer height="100%" width="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                data={subscription}
                endAngle={waterEndAngle - 360}
                innerRadius={RING_INNER}
                outerRadius={RING_OUTER}
                startAngle={waterEndAngle}
              >
                <PolarAngleAxis angleAxisId={0} domain={[0, 100]} tick={false} type="number" />
                <RadialBar cornerRadius={0} dataKey="value" isAnimationActive={false} />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5">
            <span className="text-[13px] font-bold text-(--dash-accent)">{billions(waterCost)}</span>
            <span className="text-[13px] font-bold text-(--dash-highlight-text)">
              {billions(subscriptionCost)}
            </span>
          </div>
        </div>

        <div className="order-2 flex flex-1 basis-[145px] flex-col items-start">
          <p className="text-[18px] leading-none font-bold text-foreground sm:text-[20px] 2xl:text-[26px]">
            {amount(total)}
          </p>

          <div className="mt-2.5 flex w-full items-baseline justify-start gap-4 border-b border-(--dash-border) pb-2">
            <span className="text-3xl font-bold leading-none text-foreground 2xl:text-4xl">میلیارد</span>
            <span className="text-sm text-(--dash-muted)">جمع کل</span>
          </div>

          <div className="mt-7 flex flex-col gap-3.5">
            <span className="flex items-center gap-3">
              <span className="text-[10px] text-(--dash-muted) 2xl:text-[11px]">جمع هزینه آب و فاضلاب</span>
              <span className="h-[3px] w-10 rounded-full bg-(--dash-accent) 2xl:w-16" />
            </span>
            <span className="flex items-center gap-3">
              <span className="text-[10px] text-(--dash-muted) 2xl:text-[11px]">جمع اشتراک ماهانه</span>
              <span className="h-[3px] w-10 rounded-full bg-(--dash-highlight) 2xl:w-16" />
            </span>
          </div>
        </div>
      </div>
    </DashboardCard>
  );
}
