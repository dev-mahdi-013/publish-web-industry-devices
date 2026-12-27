import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { appRoleOf } from "@/shared/profile/roles";
import { BillsArcCard } from "../components/BillsArcCard";
import { CalendarCard } from "../components/CalendarCard";
import { CapacityCard } from "../components/CapacityCard";
import { MailCard } from "../components/MailCard";
import { MonthlyShareCard } from "../components/MonthlyShareCard";
import { MunicipalGaugeCard } from "../components/MunicipalGaugeCard";
import { UnitsOverviewCard } from "../components/UnitsOverviewCard";

export function DashboardPage() {
  const { role } = useActiveRole();

  const appRole = appRoleOf(role);

  // The safety agent dashboard is the safety gauge chart of its design.
  if (appRole === "safety-agent") {
    return (
      <div className="flex justify-center pb-6 pt-8">
        <div className="w-full max-w-[420px]">
          <MunicipalGaugeCard label="شاخص ایمنی شهر" />
        </div>
      </div>
    );
  }

  // The financial manager dashboard keeps the overview, the calendar and the monthly share.
  if (appRole === "financial-agent") {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="xl:h-[300px]">
            <UnitsOverviewCard />
          </div>
          <div className="xl:h-[300px]">
            <CalendarCard />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="hidden xl:block" />
          <MonthlyShareCard />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* The calendar stays a 300px square; «دیتای کلی» takes the rest of the row. */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="xl:h-[300px]">
          <UnitsOverviewCard />
        </div>
        <div className="xl:h-[300px]">
          <CalendarCard />
        </div>
      </div>

      {/* minmax(0,…) columns let the cards shrink instead of forcing the grid wider than the page. */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <BillsArcCard />
        <MonthlyShareCard />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <MailCard />
        <CapacityCard />
      </div>

      <div className="flex justify-end">
        <div className="w-full xl:w-[420px]">
          <MunicipalGaugeCard />
        </div>
      </div>
    </div>
  );
}
