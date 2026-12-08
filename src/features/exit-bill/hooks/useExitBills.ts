import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import { fetchExitBillInfo, fetchExitBills } from "../api/exit-bill.api";
import type { ExitBillRow } from "../data";

/** The exit bills of the town, read one page at a time from the service. */
export function useExitBills(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "exit-bills", roleId, search], (page) =>
    fetchExitBills(page, search),
  );
}

/** The full record of one exit bill; the list row keeps the dialog filled until it arrives. */
export function useExitBillInfo(row: ExitBillRow | null): ExitBillRow | null {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "exit-bill-info", row?.apiId, roleId],
    queryFn: () => fetchExitBillInfo(row as ExitBillRow),
    enabled: Boolean(row?.apiId),
  });

  return query.data ?? row;
}
