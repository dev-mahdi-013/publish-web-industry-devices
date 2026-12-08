import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import {
  approveWarns,
  fetchAlertBills,
  fetchWasteBills,
  fetchWaterBills,
} from "../api/bills.api";
import type { BillStatusFilter } from "../data";

// The active role is part of every key, so a role switch reads the bills again.

/** «آب و فاضلاب» rows of the bills page, read one page at a time. */
export function useWaterBills(
  status: BillStatusFilter = "approved",
  search = "",
  enabled = true,
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    ["industry", "bills", "water", roleId, status, search],
    (page) => fetchWaterBills(status, search, page),
    // The page calls this hook on every tab; only the water tab may read the water list.
    enabled,
  );
}

/** «زباله و نخاله» rows of the bills page, read one page at a time. */
export function useWasteBills(status: BillStatusFilter = "approved", search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "bills", "waste", roleId, status, search], (page) =>
    fetchWasteBills(status, search, page),
  );
}

/** «اخطارهای فاضلاب» rows of the bills page, read one page at a time. */
export function useAlertBills(
  status: BillStatusFilter = "approved",
  search = "",
  enabled = true,
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    ["industry", "bills", "alerts", roleId, status, search],
    (page) => fetchAlertBills(status, search, page),
    enabled,
  );
}

/** Approves the selected warns on the server, then reads the alerts again. */
export function useApproveWarns() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: approveWarns,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry", "bills", "alerts"] });
      toast.success("اخطارها تایید شدند");
    },
    onError: (error) => toast.danger(getErrorMessage(error, "تایید اخطارها انجام نشد")),
  });
}
