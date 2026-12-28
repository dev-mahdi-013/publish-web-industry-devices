import { toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { getErrorMessage } from "@/lib/http";
import { appRoleOf } from "@/shared/profile/roles";
import {
  addTechnicalAgent,
  editTechnicalAgent,
  fetchTechnicalAgents,
  removeTechnicalAgent,
  type AgentsScope,
  type TechnicalAgentRecord,
} from "../api/technical-agents.api";

const technicalAgentsKey = (activeRoleId: string | null, scope: AgentsScope) =>
  ["industry", `${scope}-agents`, activeRoleId] as const;

function useAgentsScope(): AgentsScope {
  const { role } = useActiveRole();
  const appRole = appRoleOf(role);
  return appRole === "guard" || appRole === "guard-agent" ? "guard" : "technical";
}

export function useTechnicalAgents() {
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const scope = useAgentsScope();

  const query = useQuery({
    queryKey: technicalAgentsKey(activeRoleId, scope),
    queryFn: () => fetchTechnicalAgents(scope),
  });

  return {
    agents: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

export function useAddTechnicalAgent() {
  const queryClient = useQueryClient();
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const scope = useAgentsScope();
  const agentWord = scope === "guard" ? "نگهبان" : "مامور";

  return useMutation({
    mutationFn: (agent: { name: string; phone: string; accessDepartments: number[] }) =>
      addTechnicalAgent(agent, scope),
    onSuccess: () => {
      toast.success(`${agentWord} به این نقش اضافه شد`);
      return queryClient.invalidateQueries({ queryKey: technicalAgentsKey(activeRoleId, scope) });
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, `افزودن ${agentWord} انجام نشد`)),
  });
}

export function useEditTechnicalAgent() {
  const queryClient = useQueryClient();
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const scope = useAgentsScope();
  const agentWord = scope === "guard" ? "نگهبان" : "مامور";

  return useMutation({
    mutationFn: (agent: { userId: string; accessDepartments: number[] }) =>
      editTechnicalAgent(agent, scope),
    onSuccess: () => {
      toast.success(`دسترسی های ${agentWord} ذخیره شد`);
      return queryClient.invalidateQueries({ queryKey: technicalAgentsKey(activeRoleId, scope) });
    },
    onError: (error) => toast.danger(getErrorMessage(error, "ذخیره دسترسی ها انجام نشد")),
  });
}

export function useRemoveTechnicalAgent() {
  const queryClient = useQueryClient();
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const scope = useAgentsScope();
  const agentWord = scope === "guard" ? "نگهبان" : "مامور";

  return useMutation({
    mutationFn: (agent: Pick<TechnicalAgentRecord, "userId" | "roleId">) =>
      removeTechnicalAgent(agent, scope),
    onSuccess: () => {
      toast.success(`${agentWord} از این نقش برداشته شد`);
      return queryClient.invalidateQueries({ queryKey: technicalAgentsKey(activeRoleId, scope) });
    },
    onError: (error) =>
      toast.danger(getErrorMessage(error, `برداشتن ${agentWord} انجام نشد`)),
  });
}
