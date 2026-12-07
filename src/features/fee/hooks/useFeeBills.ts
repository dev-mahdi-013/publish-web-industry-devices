import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { useSessionStore } from "@/features/auth/stores/session.store";
import {
  approveWarns,
  fetchAlertBills,
  fetchWasteBills,
  fetchWaterBills,
} from "../api/bills.api";
import type { BillStatusFilter } from "../data";

// The active role is part of every key, so a role switch reads the bills again.

/** «آب و فاضلاب» rows of the bills page, read again whenever the status filter changes. */
export function useWaterBills(
  status: BillStatusFilter = "approved",
  search = "",
  enabled = true,
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const query = useQuery({
    queryKey: ["industry", "bills", "water", roleId, status, search],
    queryFn: () => fetchWaterBills(status, search),
    // The page calls this hook on every tab; only the water tab may read the water list.
    enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** «زباله و نخاله» rows of the bills page, read for the selected status only. */
export function useWasteBills(status: BillStatusFilter = "approved", search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const query = useQuery({
    queryKey: ["industry", "bills", "waste", roleId, status, search],
    queryFn: () => fetchWasteBills(status, search),
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** «اخطارهای فاضلاب» rows of the bills page, read for the selected status only. */
export function useAlertBills(
  status: BillStatusFilter = "approved",
  search = "",
  enabled = true,
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const query = useQuery({
    queryKey: ["industry", "bills", "alerts", roleId, status, search],
    queryFn: () => fetchAlertBills(status, search),
    enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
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
