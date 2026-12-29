import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { fetchLimitedUnits } from "../api/limited-units.api";

export function useLimitedUnits(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useQuery({
    queryKey: ["industry", "limited-units", roleId, search],
    queryFn: () => fetchLimitedUnits(search),
  });
}
