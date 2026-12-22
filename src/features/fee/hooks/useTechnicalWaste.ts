import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useSessionStore } from "@/features/auth/stores/session.store";
import type { BillStatusFilter } from "@/features/fee/data";
import { useServerList } from "@/shared/hooks/useServerPagination";
import {
  addTechnicalWaste,
  deleteTechnicalWaste,
  fetchTechnicalWasteBills,
  updateTechnicalWaste,
  type TechnicalWastePayload,
} from "../api/technical-waste.api";

export function useTechnicalWasteBills(status: BillStatusFilter, search = "") {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    ["industry", "technical-waste-bills", roleId, status, search],
    (page) => fetchTechnicalWasteBills(status, search, page),
  );
}

export function useAddTechnicalWaste() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addTechnicalWaste,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("زباله و نخاله ثبت شد");
    },
  });
}

export function useUpdateTechnicalWaste() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: TechnicalWastePayload }) =>
      updateTechnicalWaste(itemId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("زباله و نخاله ویرایش شد");
    },
  });
}

export function useDeleteTechnicalWaste() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTechnicalWaste,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("زباله و نخاله حذف شد");
    },
  });
}
