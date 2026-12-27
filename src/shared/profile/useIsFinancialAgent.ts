import { useSessionStore } from "@/features/auth/stores/session.store";
import { appRoleOf } from "./roles";

/** True while the active role is the town's financial manager. */
export function useIsFinancialAgent() {
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const roles = useSessionStore((state) => state.session?.user.roles);
  const role = roles?.find((item) => item.id === activeRoleId) ?? roles?.[0];
  return appRoleOf(role) === "financial-agent";
}
