import { toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import { addLand, editLand, fetchLands, fetchTowns, type LandInput } from "../api/lands.api";

const LANDS_QUERY_KEY = ["industry", "la", "lands"];

/** The towns of the province, for the radio list. */
export function useTowns() {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "towns", roleId],
    queryFn: fetchTowns,
  });

  return {
    towns: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The lands of one town as contract rows, read one page at a time from the service. */
export function useLands(townId: string) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    [...LANDS_QUERY_KEY, roleId, townId],
    (page) => fetchLands(townId, page),
    Boolean(townId),
  );
}

/** Registers a new contract (land) and refreshes the list. */
export function useAddLand() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ townId, input }: { townId: string; input: LandInput }) =>
      addLand(townId, input),
    onSuccess: () => {
      toast.success("قرارداد ثبت شد");
      return queryClient.invalidateQueries({ queryKey: LANDS_QUERY_KEY });
    },
  });
}

/** Saves the code, area and location of a land and refreshes the list. */
export function useEditLand() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ landId, input }: { landId: string; input: LandInput }) =>
      editLand(landId, input),
    onSuccess: () => {
      toast.success("قرارداد ویرایش شد");
      return queryClient.invalidateQueries({ queryKey: LANDS_QUERY_KEY });
    },
  });
}
