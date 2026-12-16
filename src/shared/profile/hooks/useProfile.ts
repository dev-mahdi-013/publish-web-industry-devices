import { useMemo } from "react";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { resolveActiveRoleId } from "../roles";
import type { Profile } from "../types";

/** The Account Service has no profile endpoint; the user's details come with the login response. */
export function useProfile() {
  const session = useSessionStore((state) => state.session);
  const activeRoleId = useSessionStore((state) => state.activeRoleId);

  const data = useMemo<Profile | undefined>(() => {
    if (!session) return undefined;
    const resolvedActiveRoleId = resolveActiveRoleId(session.user.roles, activeRoleId);
    // The flag is read from the active (main) role only.
    const activeRole = session.user.roles.find((role) => role.id === resolvedActiveRoleId);
    return {
      fullName: session.user.name,
      phone: session.user.phone,
      roles: session.user.roles,
      activeRoleId: resolvedActiveRoleId,
      townDeputyHaveAccess: activeRole?.townDeputyHaveAccess === true,
    };
  }, [session, activeRoleId]);

  return { data };
}
