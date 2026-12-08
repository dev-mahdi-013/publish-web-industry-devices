import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import { fetchIndustrialUnits } from "../api/units.api";

/** The companies of the town with their units, read one page at a time from the service. */
export function useIndustrialUnits(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "units", roleId, search], (page) =>
    fetchIndustrialUnits(page, search),
  );
}
