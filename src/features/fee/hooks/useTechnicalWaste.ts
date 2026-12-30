import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import {
  addTechnicalWaste,
  deleteTechnicalWaste,
  fetchTechnicalWasteBills,
  updateTechnicalWaste,
  type TechnicalWasteFilters,
  type TechnicalWastePayload,
  type TechnicalWasteStatus,
} from "../api/technical-waste.api";

export function useTechnicalWasteBills(
  status: TechnicalWasteStatus = "approved",
  search = "",
  sort = "",
  filters: TechnicalWasteFilters = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    [
      "industry",
      "technical-waste-bills",
      roleId,
      status,
      search,
      sort,
      filters.from,
      filters.to,
    ],
    (page) => fetchTechnicalWasteBills(status, search, page, sort, filters),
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
