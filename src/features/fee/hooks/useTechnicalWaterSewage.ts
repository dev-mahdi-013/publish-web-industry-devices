import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@heroui/react";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import {
  addTechnicalWaterBill,
  deleteTechnicalWaterBill,
  fetchLandLastReadings,
  fetchTechnicalMeterImageUrl,
  fetchTechnicalWaterBills,
  searchTechnicalLandOptions,
  updateTechnicalWaterBill,
  uploadTechnicalMeterImage,
  type TechnicalBillStatus,
  type TechnicalWaterFilters,
  type TechnicalWaterMeterPayload,
} from "../api/technical-water-sewage.api";

export function useTechnicalWaterBills(
  status: TechnicalBillStatus = "approved",
  search = "",
  sort = "",
  filters: TechnicalWaterFilters = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    [
      "industry",
      "technical-water-bills",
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
    (page) => fetchTechnicalWaterBills(status, search, page, sort, filters),
  );
}

export function useTechnicalLandOptions(search: string, enabled = true) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const keyword = search.trim();

  return useQuery({
    queryKey: ["industry", "technical-land-options", roleId, keyword],
    queryFn: () => searchTechnicalLandOptions(keyword),
    enabled: enabled && keyword.length >= 3,
  });
}

export function useLandLastReadings(landId: string | null) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useQuery({
    queryKey: ["industry", "technical-land-last-readings", roleId, landId],
    queryFn: () => fetchLandLastReadings(landId as string),
    enabled: Boolean(landId),
  });
}

export function useMeterImageUrl(imageId: string) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useQuery({
    queryKey: ["industry", "technical-meter-image", roleId, imageId],
    queryFn: () => fetchTechnicalMeterImageUrl(imageId),
    enabled: Boolean(imageId),
  });
}

export function useUploadMeterImage() {
  return useMutation({
    mutationFn: uploadTechnicalMeterImage,
  });
}

export function useAddTechnicalWaterBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addTechnicalWaterBill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("کنتورخوانی ثبت شد");
    },
  });
}

export function useUpdateTechnicalWaterBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: TechnicalWaterMeterPayload }) =>
      updateTechnicalWaterBill(itemId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("کنتورخوانی ویرایش شد");
    },
  });
}

export function useDeleteTechnicalWaterBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTechnicalWaterBill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["industry"] });
      toast.success("کنتورخوانی حذف شد");
    },
  });
}
