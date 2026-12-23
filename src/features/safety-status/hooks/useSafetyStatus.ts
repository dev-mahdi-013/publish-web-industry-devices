import { toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import { getErrorMessage } from "@/lib/http";
import {
  addRawMaterial,
  fetchRawMaterials,
  fetchSafetyDetail,
  fetchSafetyRequests,
  fetchSafetyRows,
  removeRawMaterial,
  submitSafetyState,
  type SafetyScope,
} from "../api/safety.api";
import type { SafetyFormValues } from "../data";

/** The safety inspections of the town, read one page at a time from the service. */
export function useSafetyStatus(search = "", scope: SafetyScope = "town") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "safety", roleId, scope, search], (page) =>
    fetchSafetyRows(page, search, scope),
  );
}

/** The review requests («درخواست‌ها») of the safety agent, read one page at a time from the service. */
export function useSafetyRequests(search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(["industry", "safety-requests", roleId, search], (page) =>
    fetchSafetyRequests(page, search),
  );
}

/** The full safety record of one company/land, read only when its ids are known. */
export function useSafetyDetail(
  companyId?: string,
  landId?: string,
  enabled = true,
  scope: SafetyScope = "town",
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "safety-detail", roleId, scope, companyId, landId],
    queryFn: () => fetchSafetyDetail(companyId!, landId!, scope),
    enabled: enabled && !!companyId && !!landId,
  });

  return {
    detail: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The raw materials («مواد اولیه») of one company/land. */
export function useRawMaterials(companyId?: string, landId?: string, enabled = true) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "raw-materials", roleId, companyId, landId],
    queryFn: () => fetchRawMaterials(companyId!, landId!),
    enabled: enabled && !!companyId && !!landId,
  });

  return {
    materials: query.data ?? [],
    isLoading: enabled && !!companyId && !!landId && query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** Adds one raw material to the company/land. */
export function useAddRawMaterial(companyId?: string, landId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { itemType: number; description: string }) =>
      addRawMaterial(companyId!, landId!, payload),
    onSuccess: () => {
      toast.success("ماده اولیه اضافه شد");
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["industry", "raw-materials"] }),
        queryClient.invalidateQueries({ queryKey: ["industry", "safety-detail"] }),
      ]);
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, "افزودن ماده اولیه انجام نشد")),
  });
}

/** Removes one raw material of the company/land. */
export function useRemoveRawMaterial(companyId?: string, landId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => removeRawMaterial(companyId!, landId!, itemId),
    onSuccess: () => {
      toast.success("ماده اولیه حذف شد");
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["industry", "raw-materials"] }),
        queryClient.invalidateQueries({ queryKey: ["industry", "safety-detail"] }),
      ]);
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, "حذف ماده اولیه انجام نشد")),
  });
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
        queryClient.invalidateQueries({ queryKey: ["industry", "safety-requests"] }),
        queryClient.invalidateQueries({ queryKey: ["industry", "safety-add-companies"] }),
        queryClient.invalidateQueries({ queryKey: ["industry", "safety-detail"] }),
      ]);
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, "ذخیره وضعیت ایمنی انجام نشد")),
  });
}