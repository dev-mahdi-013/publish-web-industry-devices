import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { appRoleOf } from "@/shared/profile/roles";
import { TechnicalAgentsPanel } from "../components/TechnicalAgentsPanel";
import { TechnicalCapacityCard } from "../components/TechnicalCapacityCard";

export function TechnicalDashboardPage() {
  const { role } = useActiveRole();
  const isTechnicalManager = appRoleOf(role) === "technical-manager";

  return (
    <div className="flex flex-col gap-5 pb-6">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(650px,calc((100%_-_1.25rem)*5/12_-_100px))_minmax(0,1fr)]">
        {isTechnicalManager && (
          <section className="h-full rounded-[26px] border border-(--dash-border) bg-(--dash-panel-surface) p-5 shadow-[0_2px_10px_rgba(16,24,40,0.04)]">
            <TechnicalAgentsPanel />
          </section>
        )}
        <div className="xl:self-start">
          <TechnicalCapacityCard />
        </div>
      </div>
    </div>
  );
}
