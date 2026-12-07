import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { fetchExitBillInfo, fetchExitBills } from "../api/exit-bill.api";
import type { ExitBillRow } from "../data";

// The active role is part of every key, so a role switch reads the exit bills again.

/** «لیست قبض های خروج» rows, read again from the server whenever the search changes. */
export function useExitBills(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const query = useQuery({
    queryKey: ["industry", "exit-bills", roleId, search],
    queryFn: () => fetchExitBills(search),
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The full record of the bill open in the details dialog; the list row shows until it arrives. */
export function useExitBillInfo(row: ExitBillRow | null) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const query = useQuery({
    queryKey: ["industry", "exit-bills", "info", roleId, row?.apiId],
    queryFn: () => fetchExitBillInfo(row as ExitBillRow),
    enabled: row !== null,
  });

  return query.data ?? row;
}
