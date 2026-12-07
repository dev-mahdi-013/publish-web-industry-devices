import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";
import { useMailSummary } from "../hooks/useDashboardOverview";
import { DashboardCard } from "./DashboardCard";

const SIZE = 92;

function MailIcon({ type }: { type: "incoming" | "outgoing" }) {
  return (
    <svg aria-hidden fill="none" height="20" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
      {type === "incoming" ? (
        <>
          <path d="M12 4v10m0 0-4-4m4 4 4-4" />
          <path d="M5 14v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />
        </>
      ) : (
        <>
          <path d="M12 14V4m0 0-4 4m4-4 4 4" />
          <path d="M5 14v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />
        </>
      )}
    </svg>
  );
}

function RingProgress({ percent, icon }: { percent: number; icon: "incoming" | "outgoing" }) {
  return (
    <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
      <RadialBarChart
        barSize={8}
        cx={SIZE / 2}
        cy={SIZE / 2}
        data={[{ name: "progress", value: percent, fill: "var(--dash-accent)" }]}
        endAngle={-270}
        height={SIZE}
        innerRadius={36}
        outerRadius={46}
        startAngle={90}
        width={SIZE}
      >
        <PolarAngleAxis angleAxisId={0} domain={[0, 100]} tick={false} type="number" />
        <RadialBar
          background={{ fill: "var(--dash-accent-track-soft)" }}
          cornerRadius={8}
          dataKey="value"
          isAnimationActive={false}
        />
      </RadialBarChart>
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-9 items-center justify-center rounded-[12px] bg-(--dash-accent-tint) text-(--dash-accent)">
          <MailIcon type={icon} />
        </span>
      </span>
    </div>
  );
}

export function MailCard() {
  const { summary } = useMailSummary();
  const received = summary?.received ?? 0;
  const sent = summary?.sent ?? 0;
  const total = received + sent;
  // Each ring shows the share of its box in the two boxes together.
  const share = (value: number) => (total ? Math.round((value / total) * 100) : 0);

  const rows = [
    {
      value: received.toLocaleString("en-US"),
      label: "نامه‌های دریافتی",
      percent: share(received),
      icon: "incoming" as const,
    },
    {
      value: sent.toLocaleString("en-US"),
      label: "نامه‌های ارسالی",
      percent: share(sent),
      icon: "outgoing" as const,
    },
  ];

  return (
    <DashboardCard className="h-full">
      <div className="flex h-full w-full flex-col justify-center divide-y divide-(--dash-border)">
        {rows.map((row) => (
          <div className="flex items-center justify-start gap-6 py-4 first:pt-0 last:pb-0" key={row.label}>
            <RingProgress icon={row.icon} percent={row.percent} />
            <div className="mt-3 flex flex-col items-start">
              <span className="text-[32px] leading-none font-bold text-foreground xl:text-[40px]">{row.value}</span>
              <span className="mt-2 text-xs font-medium text-(--dash-muted)">{row.label}</span>
            </div>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
}
