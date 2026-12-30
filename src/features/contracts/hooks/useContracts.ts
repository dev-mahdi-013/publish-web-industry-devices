import { useSessionStore } from "@/features/auth/stores/session.store";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { useServerList } from "@/shared/hooks/useServerPagination";
import { fetchContracts, type LandSort } from "../api/contracts.api";

/** The lands of the town as contracts, read one page at a time from the service. */
export function useContracts(
  search = "",
  options: { isDebtor?: boolean; sort?: LandSort } = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const isFinancial = useIsFinancialAgent();
  const { isDebtor, sort } = options;

  return useServerList(
    ["industry", "lands", roleId, search, isDebtor === undefined ? -1 : isDebtor ? 1 : 0, sort ?? 0],
    (page) =>
    fetchContracts(page, search, isFinancial, { isDebtor, sort }),
  );
}
