import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { appRoleOf } from "@/shared/profile/roles";
import { FinancialTownInfoForm } from "../components/FinancialTownInfoForm";
import { TownInfoForm } from "../components/TownInfoForm";

/** «اطلاعات شهرک صنعتی»: identity, contact and the exit-bill access settings of the town. */
export function TownInfoPage() {
  const { role } = useActiveRole();
  const isFinancialAgent = appRoleOf(role) === "financial-agent";

  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px]  p-4 lg:p-6">
        {isFinancialAgent ? <FinancialTownInfoForm /> : <TownInfoForm />}
      </section>
    </div>
  );
}
