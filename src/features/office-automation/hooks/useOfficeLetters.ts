import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import type { LetterPriority, LetterStatus, LetterTabId, OfficeLetter } from "../data";
import { fetchLetterInfo, fetchLetters } from "../api/letters.api";

export function useActiveRole() {
  const session = useSessionStore((state) => state.session);
  const activeRoleId = useSessionStore((state) => state.activeRoleId);

  return {
    roleId: activeRoleId,
    role:
      session?.user.roles.find((item) => item.id === activeRoleId) ?? session?.user.roles[0],
  };
}

/** The role's letters for the active tab and filters; any change reads them again. */
export function useOfficeLetters(params: {
  tab: LetterTabId;
  search: string;
  status: LetterStatus | "all";
  priority: LetterPriority | "all";
  sort: string;
}) {
  const { roleId, role } = useActiveRole();

  const query = useQuery({
    queryKey: [
      "industry",
      "letters",
      roleId,
      params.tab,
      params.search,
      params.status,
      params.priority,
      params.sort,
    ],
    queryFn: () => fetchLetters({ ...params, role }),
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** One letter for the details page, read from `letter/{id}/info`. */
export function useLetterInfo(id: string, fallback?: OfficeLetter, enabled = true) {
  const { role } = useActiveRole();

  const query = useQuery({
    queryKey: ["industry", "letter", role?.id, id],
    queryFn: () => fetchLetterInfo(id, role),
    enabled: enabled && id !== "",
  });

  return {
    letter: query.data ?? fallback,
    isLoading: enabled && query.isPending,
    isError: query.isError,
    error: query.error,
  };
}
