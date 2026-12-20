import { toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { getErrorMessage } from "@/lib/http";
import {
  addTechnicalAgent,
  editTechnicalAgent,
  fetchTechnicalAgents,
  removeTechnicalAgent,
  type TechnicalAgentRecord,
} from "../api/technical-agents.api";

const technicalAgentsKey = (activeRoleId: string | null) =>
  ["industry", "technical-agents", activeRoleId] as const;

export function useTechnicalAgents() {
  const activeRoleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: technicalAgentsKey(activeRoleId),
    queryFn: fetchTechnicalAgents,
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

  return useMutation({
    mutationFn: addTechnicalAgent,
    onSuccess: () => {
      toast.success("مامور به این نقش اضافه شد");
      return queryClient.invalidateQueries({ queryKey: technicalAgentsKey(activeRoleId) });
    },
    onError: (error) => toast.danger(getErrorMessage(error, "افزودن مامور انجام نشد")),
  });
}

export function useEditTechnicalAgent() {
  const queryClient = useQueryClient();
  const activeRoleId = useSessionStore((state) => state.activeRoleId);

  return useMutation({
    mutationFn: editTechnicalAgent,
    onSuccess: () => {
      toast.success("دسترسی های مامور ذخیره شد");
      return queryClient.invalidateQueries({ queryKey: technicalAgentsKey(activeRoleId) });
    },
    onError: (error) => toast.danger(getErrorMessage(error, "ذخیره دسترسی ها انجام نشد")),
  });
}

export function useRemoveTechnicalAgent() {
  const queryClient = useQueryClient();
  const activeRoleId = useSessionStore((state) => state.activeRoleId);

  return useMutation({
    mutationFn: (agent: Pick<TechnicalAgentRecord, "userId" | "roleId">) =>
      removeTechnicalAgent(agent),
    onSuccess: () => {
      toast.success("مامور از این نقش برداشته شد");
      return queryClient.invalidateQueries({ queryKey: technicalAgentsKey(activeRoleId) });
    },
    onError: (error) => toast.danger(getErrorMessage(error, "برداشتن مامور انجام نشد")),
  });
}
