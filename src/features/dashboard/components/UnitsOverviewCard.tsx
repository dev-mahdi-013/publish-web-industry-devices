import calculatorIconUrl from "@/assets/images/icons/calculator.svg";
import rulerIconUrl from "@/assets/images/icons/ruler.svg";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { useDashboardOverview } from "../hooks/useDashboardOverview";
import { DashboardCard } from "./DashboardCard";

type StatTileProps = {
  title: string;
  value: string;
  tone: "red" | "yellow";
  icon: React.ReactNode;
};

function StatTile({ title, value, tone, icon }: StatTileProps) {
  return (
    <div
      className={`flex min-h-[76px] items-center gap-3 rounded-[22px] px-4 py-3 sm:min-h-[95px] sm:gap-4 sm:px-5 sm:py-4 ${
        tone === "red" ? "bg-(--dash-danger-tint)" : "bg-(--dash-highlight-tint)"
      }`}
    >
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-2xl sm:size-11 2xl:size-14 ${
          tone === "red" ? "bg-(--dash-danger-chip) text-(--dash-danger)" : " text-(--dash-highlight-icon)"
        }`}
      >
        {icon}
      </span>
      <span
        aria-hidden
        className={`h-12 shrink-0 bg-white w-[3px]`}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex items-baseline gap-1.5 text-[20px] leading-none font-medium
          text-foreground sm:text-[24px] 2xl:text-[32px]">
          {value}
          <span className="text-[15px] font-medium text-foreground sm:text-[20px] 2xl:text-[33px]">ریال</span>
        </span>
        <span className="text-xs text-(--dash-muted) font-bold">{title}</span>
      </div>
    </div>
  );
}

export function UnitsOverviewCard() {
  const { overview } = useDashboardOverview();

  const unitsCount = overview?.unitsCount ?? 0;
  const debtorCount = overview?.debtorCount ?? 0;
  // The bars count the lands, so the axis ends at the taller one instead of the sample 1000.
  const axisMax = Math.max(unitsCount, debtorCount, 1);
  // Small counts round several ticks to the same number (e.g. 0, 0, 1, 1, 1); recharts needs unique ticks.
  const yTicks = [...new Set(Array.from({ length: 5 }, (_, index) => Math.round((axisMax * index) / 4)))];

  const bars = [
    { label: "کل", value: unitsCount, color: "var(--dash-accent)", valueColor: "var(--dash-accent-tint)" },
    { label: "بدهکار", value: debtorCount, color: "var(--dash-highlight)", valueColor: "var(--dash-highlight-contrast)" },
  ];

  const format = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 0 });

  return (
    <DashboardCard title="دیتای کلی" className="h-full">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <div className="flex w-full shrink-0 flex-col justify-start gap-3 lg:w-[300px] xl:w-[min(432px,55%)]">
          <StatTile
            icon={<img alt="" aria-hidden className="shrink-0" src={calculatorIconUrl} />}
            title="بدهکاری واحدها"
            tone="red"
            value={format(overview?.totalDebt ?? 0)}
          />
          <StatTile
            icon={<img alt="" aria-hidden className="shrink-0" src={rulerIconUrl} />}
            title="متراژ واحدها"
            tone="yellow"
            value={format(overview?.totalMeterage ?? 0)}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="h-[340px] w-full xl:h-[200px]" dir="ltr">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart data={bars} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                <CartesianGrid stroke="var(--dash-border)" strokeDasharray="3 4" vertical={false} />
                <XAxis axisLine={false} dataKey="label" tick={false} tickLine={false} />
                <YAxis
                  axisLine={false}
                  domain={[0, axisMax]}
                  tick={{ fill: "var(--dash-muted-faint)", fontSize: 8 }}
                  tickLine={false}
                  ticks={yTicks}
                  width={36}
                />
                <Bar barSize={120} dataKey="value" radius={0}>
                  {bars.map((bar) => (
                    <Cell key={bar.label} fill={bar.color} />
                  ))}
                  <LabelList
                    dataKey="value"
                    fill="var(--dash-accent-tint)"
                    fontSize={12}
                    fontWeight={600}
                    position="insideBottomLeft"
                    offset={8}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-1 flex items-center justify-center gap-8 text-[11px] text-(--dash-muted-soft)">
            {[...bars].reverse().map((bar) => (
              <span key={bar.label} className="flex items-center gap-1.5">
                <span className="size-2 rounded-[2px]" style={{ backgroundColor: bar.color }} />
                {bar.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </DashboardCard>
  );
}
