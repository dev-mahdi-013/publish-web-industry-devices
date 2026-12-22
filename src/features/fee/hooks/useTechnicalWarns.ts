import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useSessionStore } from "@/features/auth/stores/session.store";
import type { BillStatusFilter } from "@/features/fee/data";
import { useServerList } from "@/shared/hooks/useServerPagination";
import {
  addTechnicalWarn,
  deleteTechnicalWarn,
  fetchTechnicalWarns,
  updateTechnicalWarn,
  type TechnicalWarnPayload,
} from "../api/technical-warns.api";

export function useTechnicalWarns(status: BillStatusFilter, search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    ["industry", "technical-warns", roleId, status, search],
    (page) => fetchTechnicalWarns(status, search, page),
  );
}

export function useAddTechnicalWarn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addTechnicalWarn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("اخطار ثبت شد");
    },
  });
}

export function useUpdateTechnicalWarn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: TechnicalWarnPayload }) =>
      updateTechnicalWarn(itemId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("اخطار ویرایش شد");
    },
  });
}

export function useDeleteTechnicalWarn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTechnicalWarn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("اخطار حذف شد");
    },
  });
}
