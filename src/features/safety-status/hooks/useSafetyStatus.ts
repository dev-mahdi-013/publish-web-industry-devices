import { toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { getErrorMessage } from "@/lib/http";
import { fetchSafetyDetail, fetchSafetyRows, submitSafetyState } from "../api/safety.api";
import type { SafetyFormValues } from "../data";

/** The safety inspections of the town; a role switch or a new search reads them again. */
export function useSafetyStatus(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "safety", roleId, search],
    queryFn: () => fetchSafetyRows(search),
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The full safety record of one company/land, read only when its ids are known. */
export function useSafetyDetail(
  companyId?: string,
  landId?: string,
  enabled = true,
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "safety-detail", roleId, companyId, landId],
    queryFn: () => fetchSafetyDetail(companyId!, landId!),
    enabled: enabled && !!companyId && !!landId,
  });

  return {
    detail: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** Saves the manager note and the checklist of one company/land back to the server. */
export function useSubmitSafetyState() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      companyId,
      landId,
      description,
      dangerRank,
      safetyForm,
    }: {
      companyId: string;
      landId: string;
      description: string;
      dangerRank: number;
      safetyForm: SafetyFormValues;
    }) => submitSafetyState(companyId, landId, { description, dangerRank, safetyForm }),
    onSuccess: () => {
      toast.success("وضعیت ایمنی ذخیره شد");
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["industry", "safety"] }),
        queryClient.invalidateQueries({ queryKey: ["industry", "safety-detail"] }),
      ]);
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, "ذخیره وضعیت ایمنی انجام نشد")),
  });
}