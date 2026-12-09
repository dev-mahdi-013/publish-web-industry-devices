import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useServerList } from "@/shared/hooks/useServerPagination";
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

/** The role's letters for the active tab and filters, read one page at a time. */
export function useOfficeLetters(params: {
  tab: LetterTabId;
  search: string;
  status: LetterStatus | "all";
  priority: LetterPriority | "all";
  sort: string;
  /** The page to open on; the list page sends the page of the URL here. */
  startPage?: number;
  /** False keeps the request out of the network, e.g. for a new letter. */
  enabled?: boolean;
}) {
  const { roleId, role } = useActiveRole();
  const { startPage = 1, enabled = true, ...query } = params;

  return useServerList(
    [
      "industry",
      "letters",
      roleId,
      query.tab,
      query.search,
      query.status,
      query.priority,
      query.sort,
    ],
    (page) => fetchLetters({ ...query, page, role }),
    enabled,
    startPage,
  );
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
