import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import {
  acceptGuardExitBill,
  fetchExitBillInfo,
  fetchExitBills,
  fetchGuardAcceptedExitBills,
  fetchGuardExitBillInfo,
  fetchGuardExitBills,
  undoGuardExitBillAccept,
  type ExitBillFilters,
} from "../api/exit-bill.api";
import type { ExitBillRow, GuardExitBillTab } from "../data";

/** The exit bills of the town, read one page at a time from the service. */
export function useExitBills(search = "", filters: ExitBillFilters = {}) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    [
      "industry",
      "exit-bills",
      roleId,
      search,
      filters.carType,
      filters.cargoType,
      filters.state,
      filters.from,
      filters.to,
      filters.sort,
    ],
    (page) => fetchExitBills(page, search, filters),
  );
}

/** The full record of one exit bill; the list row keeps the dialog filled until it arrives. */
export function useExitBillInfo(
  row: ExitBillRow | null,
  guard = false,
): ExitBillRow | null {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: [
      "industry",
      guard ? "guard-exit-bill-info" : "exit-bill-info",
      row?.apiId,
      roleId,
    ],
    queryFn: () =>
      guard ? fetchGuardExitBillInfo(row as ExitBillRow) : fetchExitBillInfo(row as ExitBillRow),
    enabled: Boolean(row?.apiId),
  });

  return query.data ?? row;
}

export function useGuardExitBills(
  tab: GuardExitBillTab,
  search = "",
  filters: ExitBillFilters = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const searchTerm = search.trim();
  const apiSearch = searchTerm.length >= 3 ? searchTerm : "";

  return useServerList(["industry", "guard-exit-bills", roleId, tab, apiSearch, filters], (page) =>
    tab === "accepted"
      ? fetchGuardAcceptedExitBills(page, apiSearch, filters)
      : fetchGuardExitBills(page, apiSearch, filters),
  );
}

export function useGuardExitBillAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ row, tab }: { row: ExitBillRow; tab: GuardExitBillTab }) =>
      tab === "accepted"
        ? undoGuardExitBillAccept(row.apiId)
        : acceptGuardExitBill(row.apiId),
    onSuccess: (_, { row, tab }) => {
      queryClient.invalidateQueries({ queryKey: ["industry", "guard-exit-bills"] });
      queryClient.invalidateQueries({
        queryKey: ["industry", "guard-exit-bill-info", row.apiId],
      });
      toast.success(tab === "accepted" ? "تایید قبض لغو شد" : "قبض خروج تایید شد");
    },
  });
}
