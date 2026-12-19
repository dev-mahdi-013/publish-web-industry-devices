import { Cell, Pie, PieChart } from "recharts";
import { useDashboardOverview } from "../hooks/useDashboardOverview";
import { DashboardCard } from "./DashboardCard";

const WIDTH = 300;
const HEIGHT = 170;
const CX = WIDTH / 2;
const CY = 150;
const INNER_RADIUS = 95;
const OUTER_RADIUS = 135;

// Band segments, each sized as a share of the half-circle (sums to 100).
const SEGMENTS = [
  { name: "danger", value: 26, color: "var(--dash-danger)" },
  { name: "warning", value: 24, color: "var(--dash-accent)" },
  { name: "caution", value: 27, color: "var(--dash-highlight)" },
  { name: "safe", value: 23, color: "var(--dash-success)" },
];

const TICK_COUNT = 21;

function polar(radius: number, fraction: number) {
  // fraction 0 = left end of the arc (180°), 1 = right end (0°)
  const angle = Math.PI - fraction * Math.PI;
  return { x: CX + Math.cos(angle) * radius, y: CY - Math.sin(angle) * radius };
}

export function MunicipalGaugeCard({ label = "میانگین ایمنی شهر" }: { label?: string }) {
  const { overview } = useDashboardOverview();
  // The needle shows the average safety rate of the reviewed companies, 0 when none is reviewed.
  const valuePercent = Math.min(Math.max(Math.round(overview?.safetyAverage ?? 0), 0), 100);
  const needleTip = polar(OUTER_RADIUS - 18, valuePercent / 100);

  return (
    <DashboardCard className="h-full">
      <div className="relative mx-auto" style={{ width: WIDTH, height: HEIGHT }}>
        <PieChart width={WIDTH} height={HEIGHT}>
          <Pie
            cx={CX}
            cy={CY}
            data={SEGMENTS}
            dataKey="value"
            endAngle={0}
            innerRadius={INNER_RADIUS}
            isAnimationActive={false}
            outerRadius={OUTER_RADIUS}
            startAngle={180}
            stroke="none"
          >
            {SEGMENTS.map((segment) => (
              <Cell key={segment.name} fill={segment.color} />
            ))}
          </Pie>
        </PieChart>

        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0"
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          width={WIDTH}
        >
          {Array.from({ length: TICK_COUNT }, (_, index) => {
            const fraction = index / (TICK_COUNT - 1);
            const major = index % 5 === 0;
            const from = polar(INNER_RADIUS + 4, fraction);
            const to = polar(INNER_RADIUS + (major ? 20 : 14), fraction);
            return (
              <line
                key={index}
                stroke="var(--dash-surface)"
                strokeLinecap="round"
                strokeWidth={major ? 2.5 : 1.5}
                x1={from.x}
                x2={to.x}
                y1={from.y}
                y2={to.y}
              />
            );
          })}

          <line
            stroke="var(--dash-ink)"
            strokeLinecap="round"
            strokeWidth={3}
            x1={CX}
            x2={needleTip.x}
            y1={CY}
            y2={needleTip.y}
          />
          <circle cx={CX} cy={CY} fill="var(--dash-surface)" r={9} stroke="var(--dash-ink)" strokeWidth={3} />
        </svg>
      </div>

      <div className="mt-2 flex flex-col items-center gap-1">
        <span className="text-[28px] leading-none font-bold text-(--dash-accent)">{valuePercent}%</span>
        <span className="text-[11px] text-(--dash-accent)">{label}</span>
      </div>
    </DashboardCard>
  );
}
