import { toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { getErrorMessage } from "@/lib/http";
import { addAgent, changeDeputyAccess, fetchAgents, removeAgent } from "../api/agents.api";
import type { Agent, AgentRole } from "../data";

const agentsKey = (activeRoleId: string | null, townRole?: number) =>
  ["industry", "agents", activeRoleId, townRole] as const;

/**
 * The agents of one tab. `townRole` is the backend role number; until it is known the query
 * stays idle instead of calling a route that would answer with an error.
 */
export function useAgents(role: AgentRole, townRole: number | undefined) {
  const activeRoleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: agentsKey(activeRoleId, townRole),
    queryFn: () => fetchAgents(townRole as number),
    enabled: townRole !== undefined,
  });

  return {
    agents: (query.data ?? []).map((agent) => ({ ...agent, role })),
    isLoading: townRole !== undefined && query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

function useRefreshAgents(townRole: number | undefined) {
  const queryClient = useQueryClient();
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  return () => queryClient.invalidateQueries({ queryKey: agentsKey(activeRoleId, townRole) });
}

export function useAddAgent(townRole: number | undefined) {
  const refresh = useRefreshAgents(townRole);

  return useMutation({
    mutationFn: (agent: { name: string; phone: string }) => addAgent(townRole as number, agent),
    onSuccess: () => {
      toast.success("مامور به این نقش اضافه شد");
      return refresh();
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, "افزودن مامور انجام نشد")),
  });
}

export function useRemoveAgent(townRole: number | undefined) {
  const refresh = useRefreshAgents(townRole);

  return useMutation({
    mutationFn: (agent: Pick<Agent, "userId" | "roleId">) => removeAgent(townRole as number, agent),
    onSuccess: () => {
      toast.success("مامور از این نقش برداشته شد");
      return refresh();
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, "برداشتن مامور انجام نشد")),
  });
}

export function useChangeDeputyAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, access }: { userId: string; access: boolean }) =>
      changeDeputyAccess(userId, access),
    onSuccess: (_data, { access }) => {
      toast.success(access ? "دسترسی معاونت فعال شد" : "دسترسی معاونت غیرفعال شد");
      return queryClient.invalidateQueries({ queryKey: ["industry", "agents"] });
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, "تغییر دسترسی انجام نشد")),
  });
}
