import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { fetchDashboardData } from "../api/dashboard.api";

/** The role the app is acting as, with the same fallback the request header uses when the stored id is gone. */
function useActiveRoleTypeId() {
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const roles = useSessionStore((state) => state.session?.user.roles);

  const role = roles?.find((item) => item.id === activeRoleId) ?? roles?.[0];
  const roleTypeId = Number(role?.roleTypeId);

  return Number.isFinite(roleTypeId) ? roleTypeId : null;
}

/**
 * One shared read for every card on the dashboard: the KPI route of the active role answers with all the numbers,
 * so the page no longer lists the lands, bills and letters itself.
 */
function useDashboardData() {
  const roleTypeId = useActiveRoleTypeId();

  return useQuery({
    queryKey: ["industry", "dashboard", roleTypeId],
    queryFn: () => fetchDashboardData(roleTypeId),
    // The dashboard numbers change slowly; keeping the bundle fresh for five minutes
    // stops the whole page from refetching its lists on every visit.
    staleTime: 5 * 60_000,
  });
}

/** The numbers of the dashboard cards; a role switch reads them again. */
export function useDashboardOverview() {
  const query = useDashboardData();

  return {
    overview: query.data?.overview,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The two letter boxes behind the letters card. */
export function useMailSummary() {
  const query = useDashboardData();

  return {
    summary: query.data?.mail,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The counts and costs behind the «ماهانه» and the arc cards. */
export function useBillsSummary() {
  const query = useDashboardData();

  return {
    summary: query.data?.bills,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}
