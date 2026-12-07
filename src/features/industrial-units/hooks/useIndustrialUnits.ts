import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { fetchIndustrialUnits } from "../api/units.api";

/** The companies of the town and their lands; a role switch or a new search reads them again. */
export function useIndustrialUnits(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "companies", roleId, search],
    queryFn: () => fetchIndustrialUnits(search),
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}
