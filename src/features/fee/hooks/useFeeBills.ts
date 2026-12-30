import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { getErrorMessage } from "@/lib/http";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { useServerList } from "@/shared/hooks/useServerPagination";
import {
  approveWarns,
  approveWasteBills,
  approveWaterBills,
  fetchAlertBills,
  fetchWasteBills,
  fetchWaterBills,
  type AlertBillFilters,
  type BillTableFilterStatus,
  type WasteBillFilters,
  type WaterBillFilters,
} from "../api/bills.api";

// The active role is part of every key, so a role switch reads the bills again.

/** «آب و فاضلاب» rows of the bills page, read one page at a time. */
export function useWaterBills(
  status: BillTableFilterStatus = "approved",
  search = "",
  enabled = true,
  sort = "",
  filters: WaterBillFilters = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const isFinancial = useIsFinancialAgent();

  return useServerList(
    [
      "industry",
      "bills",
      "water",
      roleId,
      status,
      search,
      sort,
      filters.branchSize,
      filters.from,
      filters.to,
      filters.hasExcessWaterUsage,
      filters.meterIsBroken,
      filters.meterIsReset,
    ],
    (page) => fetchWaterBills(status, search, page, isFinancial, sort, filters),
    // The page calls this hook on every tab; only the water tab may read the water list.
    enabled,
  );
}

/** «زباله و نخاله» rows of the bills page, read one page at a time. */
export function useWasteBills(
  status: BillTableFilterStatus = "approved",
  search = "",
  enabled = true,
  sort = "",
  filters: WasteBillFilters = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const isFinancial = useIsFinancialAgent();

  return useServerList(
    ["industry", "bills", "waste", roleId, status, search, sort, filters.from, filters.to],
    (page) => fetchWasteBills(status, search, page, isFinancial, sort, filters),
    enabled,
  );
}

/** «اخطارهای فاضلاب» rows of the bills page, read one page at a time. */
export function useAlertBills(
  status: BillTableFilterStatus = "approved",
  search = "",
  enabled = true,
  filters: AlertBillFilters = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    [
      "industry",
      "bills",
      "alerts",
      roleId,
      status,
      search,
      filters.branchSize,
      filters.from,
      filters.to,
      filters.hasExcessWaterUsage,
    ],
    (page) => fetchAlertBills(status, search, page, filters),
    enabled,
  );
}

/** Approves the selected waste bills on the server, then reads the waste list again. */
export function useApproveWasteBills() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, toState = 2 }: { ids: string[]; toState?: number }) =>
      approveWasteBills(ids, toState),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["industry", "bills", "waste"] });
      toast.success(
        variables?.toState === 1
          ? "لغو تایید زباله و نخاله انجام شد"
          : "زباله و نخاله تایید شدند",
      );
    },
    onError: (error) => toast.danger(getErrorMessage(error, "تایید زباله و نخاله انجام نشد")),
  });
}

/** Approves the selected water bills on the server, then reads the water list again. */
export function useApproveWaterBills() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, toState = 2 }: { ids: string[]; toState?: number }) =>
      approveWaterBills(ids, toState),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["industry", "bills", "water"] });
      toast.success(
        variables?.toState === 1 ? "لغو تایید قبوض آب انجام شد" : "قبوض آب تایید شدند",
      );
    },
  });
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
