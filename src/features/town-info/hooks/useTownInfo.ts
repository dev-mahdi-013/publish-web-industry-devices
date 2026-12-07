import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { fetchTownInfo } from "../api/townInfo.api";

export function useTownInfo() {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "townInfo", roleId],
    queryFn: () => fetchTownInfo(),
  });

  return {
    data: query.data ?? null,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}
