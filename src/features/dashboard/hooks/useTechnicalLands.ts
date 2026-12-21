import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import {
  usePagedTab,
  useServerList,
  type PageControl,
} from "@/shared/hooks/useServerPagination";
import {
  fetchTechnicalLandByCode,
  fetchTechnicalLandWarns,
  fetchTechnicalLandWaste,
  fetchTechnicalLandWater,
  fetchTechnicalLands,
} from "../api/technical-lands.api";

export function useTechnicalLands(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "technical-lands", roleId, search], (page) =>
    fetchTechnicalLands(page, search),
  );
}

export function useTechnicalLand(code: string) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "technical-land", roleId, code],
    queryFn: () => fetchTechnicalLandByCode(code),
    enabled: Boolean(code),
  });

  return {
    land: query.data ?? null,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

export function useTechnicalLandWater(
  landId: string | null,
  enabled = true,
  control?: PageControl,
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const list = useServerList(
    ["industry", "technical-land-water", landId, roleId],
    (page) => fetchTechnicalLandWater(landId as string, page),
    Boolean(landId) && enabled,
  );

  return usePagedTab(list, control);
}

export function useTechnicalLandWaste(
  landId: string | null,
  enabled = true,
  control?: PageControl,
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const list = useServerList(
    ["industry", "technical-land-waste", landId, roleId],
    (page) => fetchTechnicalLandWaste(landId as string, page),
    Boolean(landId) && enabled,
  );

  return usePagedTab(list, control);
}

export function useTechnicalLandWarns(
  landId: string | null,
  enabled = true,
  control?: PageControl,
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const list = useServerList(
    ["industry", "technical-land-warns", landId, roleId],
    (page) => fetchTechnicalLandWarns(landId as string, page),
    Boolean(landId) && enabled,
  );

  return usePagedTab(list, control);
}
