import { toast } from "@heroui/react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
import type { Paginated } from "@/shared/types/api";
import {
  addLand,
  editLand,
  fetchLands,
  fetchTowns,
  type ApiLand,
  type LandInput,
} from "../api/lands.api";
import type { ContractRow } from "../data";

const LANDS_QUERY_KEY = ["industry", "la", "lands"];

type LandPages = InfiniteData<Paginated<ContractRow>>;

/** Reads the updated land from the service response, if it carries one. */
function landFromResponse(response: unknown): (Partial<ApiLand> & { _id: string }) | null {
  if (!response || typeof response !== "object") return null;
  const record = response as Record<string, unknown>;
  const candidate = (record.land ?? record.data ?? record) as Record<string, unknown>;
  if (typeof candidate._id !== "string") return null;
  return candidate as Partial<ApiLand> & { _id: string };
}

/** Applies the updated land to the cached pages, so the list needs no new request. */
function applyLandUpdate(queryClient: QueryClient, row: ContractRow, mode: "add" | "edit") {
  queryClient.setQueriesData<LandPages>({ queryKey: LANDS_QUERY_KEY }, (old) => {
    if (!old) return old;
    const exists = old.pages.some((page) => page.items.some((item) => item.id === row.id));
    if (mode === "edit" || exists) {
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          items: page.items.map((item) => (item.id === row.id ? row : item)),
        })),
      };
    }
    // A new row goes at the end of the last loaded page.
    let targetIndex = 0;
    old.pages.forEach((page, index) => {
      const target = old.pages[targetIndex];
      if (target && page.page > target.page) targetIndex = index;
    });
    const pages = old.pages.map((page, index) =>
      index === targetIndex ? { ...page, items: [...page.items, row] } : page,
    );
    const lastPage = pages[pages.length - 1];
    if (lastPage) {
      pages[pages.length - 1] = { ...lastPage, total: lastPage.total + 1 };
    }
    return { ...old, pages };
  });
}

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

/** The lands of one town as contract rows; the service is read once, then kept in the cache. */
export function useLands(townId: string) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  return useServerList(
    [...LANDS_QUERY_KEY, roleId, townId],
    (page) => fetchLands(townId, page),
    Boolean(townId),
    1,
    {
      staleTime: Infinity,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  );
}

/** Registers a new contract (land) and adds the returned land to the cached list. */
export function useAddLand() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ townId, input }: { townId: string; input: LandInput }) =>
      addLand(townId, input),
    onSuccess: (response, variables) => {
      const land = landFromResponse(response);
      if (land) {
        applyLandUpdate(
          queryClient,
          {
            id: land._id,
            code: land.codeId ?? variables.input.codeId,
            area: land.meterage ?? variables.input.meterage,
            location: land.location ?? variables.input.location,
          },
          "add",
        );
      }
      toast.success("قرارداد ثبت شد");
    },
  });
}

/** Saves the code, area and location of a land and updates the cached row from the response. */
export function useEditLand() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ landId, input }: { landId: string; input: LandInput }) =>
      editLand(landId, input),
    onSuccess: (response, variables) => {
      const land = landFromResponse(response);
      applyLandUpdate(
        queryClient,
        {
          id: land?._id ?? variables.landId,
          code: land?.codeId ?? variables.input.codeId,
          area: land?.meterage ?? variables.input.meterage,
          location: land?.location ?? variables.input.location,
        },
        "edit",
      );
      toast.success("قرارداد ویرایش شد");
    },
  });
}
