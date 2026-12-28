import arrowLeftUrl from "@/assets/images/icons/arrow-left.svg";
import confirmationReceiptUrl from "@/assets/images/icons/confirmation-receipt.svg";
import invoiceExitUrl from "@/assets/images/icons/Invoice-exit.svg";
import { cargoLabels, carModelLabels } from "@/features/exit-bill/data";
import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { appRoleOf } from "@/shared/profile/roles";
import { Cell, Pie, PieChart } from "recharts";
import { useBillsSummary } from "../hooks/useDashboardOverview";
import { DashboardCard } from "./DashboardCard";

const WIDTH = 340;
const HEIGHT = 230;
const CX = WIDTH / 2;
const CY = 182;
const INNER_RADIUS = 112;
const OUTER_RADIUS = 143;

// The half-circle runs from 0% (left, 180°) to 100% (right, 0°).
const percentToAngle = (percent: number) => 180 - percent * 1.8;

const TRACK = [{ name: "track", value: 100 }];
const CONFIRMED = [{ name: "confirmed", value: 100 }];
const OUTGOING = [{ name: "outgoing", value: 100 }];

function BillValue({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center ">
      <span className="flex size-8 items-center justify-center rounded-[9px]">
        {icon}
      </span>
      <span className="!text-xl text-foreground font-bold mt-1 sm:!text-2xl">{value}</span>
      <span className="text-xs text-(--dash-label-muted) font-bold sm:text-sm">{label}</span>
    </div>
  );
}

export function BillsArcCard() {
  const { role } = useActiveRole();
  const appRole = appRoleOf(role);
  const isGuard = appRole === "guard" || appRole === "guard-agent";
  const { summary } = useBillsSummary();
  const format = (value: number | undefined) => (value ?? 0).toLocaleString("en-US");
  // The yellow part of the arc is the share of the exit bills the guard has not accepted yet.
  const exitBills = summary?.exitBills ?? 0;
  const approvedBills = summary?.approvedBills ?? 0;
  const unapprovedShare = exitBills
    ? Math.min(Math.max((exitBills - approvedBills) / exitBills, 0), 1) * 100
    : 0;
  const unapprovedEndAngle = percentToAngle(unapprovedShare);
  // The exit bill codes have names in `exit-bill/data`; a value without a name stays a number.
  const named = (code: number | undefined, labels: Record<number, string>) => {
    if (code === undefined || code === 0) return format(0);
    return labels[code] ?? format(code);
  };

  return (
    <DashboardCard
      bulletClassName={isGuard ? "bg-[#454545]" : undefined}
      className="h-full"
      title="ماهانه"
      titleClassName={isGuard ? "text-[16px] text-[#454545]" : undefined}
    >
      <div
        className="relative flex h-[180px] justify-center sm:h-[230px]"
        style={{
          backgroundImage:
            "linear-gradient(var(--dash-border) 1px, transparent 1px), linear-gradient(90deg, var(--dash-border) 1px, transparent 1px)",
          backgroundSize: "10px 10px",
        }}
      >
        <PieChart
          className="mx-auto scale-x-[0.8] scale-y-[0.8] sm:scale-x-110 sm:scale-y-110 xl:scale-x-[1.36] xl:scale-y-[1.5]"
          height={HEIGHT}
          width={WIDTH}
        >
          <Pie
            cx={CX}
            cy={CY}
            data={TRACK}
            dataKey="value"
            endAngle={0}
            innerRadius={INNER_RADIUS}
            isAnimationActive={false}
            outerRadius={OUTER_RADIUS}
            startAngle={180}
            stroke="none"
          >
            <Cell fill="var(--dash-track)" />
          </Pie>
          <Pie
            cornerRadius={12}
            cx={CX}
            cy={CY}
            data={CONFIRMED}
            dataKey="value"
            endAngle={0}
            innerRadius={INNER_RADIUS}
            isAnimationActive={false}
            outerRadius={OUTER_RADIUS}
            startAngle={180}
            stroke="none"
          >
            <Cell fill="var(--dash-accent)" />
          </Pie>
          <Pie
            cornerRadius={12}
            cx={CX}
            cy={CY}
            data={OUTGOING}
            dataKey="value"
            endAngle={unapprovedEndAngle}
            innerRadius={INNER_RADIUS}
            isAnimationActive={false}
            outerRadius={OUTER_RADIUS}
            startAngle={percentToAngle(0)}
            stroke="none"
          >
            <Cell fill="var(--dash-highlight)" />
          </Pie>
        </PieChart>

        {/* Desktop: the values sit inside the arc like the original design. */}
        <div className="absolute inset-x-0 bottom-3 hidden items-end justify-center gap-14 xl:flex">
          <BillValue
            icon={<img alt="" aria-hidden height={21} src={invoiceExitUrl} width={21} />}
            label="قبض خروج"
            value={format(summary?.exitBills)}
          />
          <BillValue
            icon={<img alt="" aria-hidden height={21} src={confirmationReceiptUrl} width={21} />}
            label="قبض تاییدی"
            value={format(summary?.approvedBills)}
          />
        </div>
      </div>

      {/* Mobile/tablet: the same values as a row below the arc. */}
      <div className="mt-4 flex items-center justify-center gap-10 xl:hidden 2xl:gap-14">
        <BillValue
          icon={<img alt="" aria-hidden height={21} src={invoiceExitUrl} width={21} />}
          label="قبض خروج"
          value={format(summary?.exitBills)}
        />
        <BillValue
          icon={<img alt="" aria-hidden height={21} src={confirmationReceiptUrl} width={21} />}
          label="قبض تاییدی"
          value={format(summary?.approvedBills)}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:mt-5 sm:gap-2">
        <span className="flex items-center gap-1.5 rounded-full bg-(--dash-track) px-2 py-1 text-[9px] sm:px-3 sm:py-1.5 sm:text-[11px] font-semibold text-foreground">
          <span aria-hidden className="size-1.5 rounded-full bg-foreground" />
          آمار بیشترین خروجی‌ها
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-(--dash-border) bg-(--dash-track) px-2 py-1 text-[9px] sm:px-3 sm:py-1.5 sm:text-[11px] text-(--dash-muted-strong)">
          <img alt="" aria-hidden className="shrink-0" height={8} src={arrowLeftUrl} width={12} />
          <span className="font-semibold text-foreground">
            {named(summary?.mostCarType, carModelLabels)}
          </span>
          <span>{format(summary?.mostCarTypeCount)}</span>
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-(--dash-border) bg-(--dash-track) px-2 py-1 text-[9px] sm:px-3 sm:py-1.5 sm:text-[11px] text-(--dash-muted-strong)">
          <img alt="" aria-hidden className="shrink-0" height={8} src={arrowLeftUrl} width={12} />
          <span className="font-semibold text-foreground">
            {named(summary?.mostCargo, cargoLabels)}
          </span>
          <span>{format(summary?.mostCargoCount)}</span>
        </span>
      </div>
    </DashboardCard>
  );
}
