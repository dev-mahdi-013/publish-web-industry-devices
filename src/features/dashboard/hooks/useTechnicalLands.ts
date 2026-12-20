import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import { fetchTechnicalLands } from "../api/technical-lands.api";

export function useTechnicalLands(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "technical-lands", roleId, search], (page) =>
    fetchTechnicalLands(page, search),
  );
}
