import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import { fetchContracts } from "../api/contracts.api";

/** The lands of the town as contracts, read one page at a time from the service. */
export function useContracts(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "lands", roleId, search], (page) =>
    fetchContracts(page, search),
  );
}
