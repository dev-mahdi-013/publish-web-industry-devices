import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import { fetchCompanyUnits } from "../api/units.api";

/** The companies of the town with their lands, read one page at a time from the service. */
export function useCompanyUnits(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "company-units", roleId, search], (page) =>
    fetchCompanyUnits(page, search),
  );
}

/** First page of the companies that match a keyword, for the «ایجاد / جستجوی واحد صنعتی» dialog. */
export function useCompanySearch(keyword: string) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const search = keyword.trim();

  return useQuery({
    queryKey: ["industry", "company-units", roleId, "search", search],
    queryFn: () => fetchCompanyUnits(1, search),
    enabled: search.length >= 3,
  });
}
