import { Navigate, Outlet } from "react-router";
import { useSession } from "@/features/auth/hooks/useSession";
import { useProfile } from "@/shared/profile/hooks/useProfile";
import { usePickedRoleStore } from "@/shared/stores/picked-role.store";
import { activeRoleOf, appRoleOf, homePathFor, type AppRole } from "@/shared/profile/roles";

export function RequireAuth() {
  const { isAuthenticated } = useSession();
  return isAuthenticated ? <Outlet /> : <Navigate replace to="/login" />;
}

export function GuestOnly() {
  const { isAuthenticated } = useSession();
  return isAuthenticated ? <Navigate replace to="/" /> : <Outlet />;
}

export function useAppRole() {
  const profile = useProfile();
  const picked = usePickedRoleStore((state) =>
    state.phone === profile.data?.phone ? state.appRole : null,
  );
  // Only the company verification pages follow a picked role the account does not hold.
  return picked === "companies-registerer" ? picked : appRoleOf(activeRoleOf(profile.data));
}

/** Lands on the first page of the active role's menu. */
export function RoleHome() {
  return <Navigate replace to={homePathFor(useAppRole())} />;
}

/** Sends a role that has its own version of a page to that version. */
export function RedirectAppRole({ role, to }: { role: AppRole; to: string }) {
  return useAppRole() === role ? <Navigate replace to={to} /> : <Outlet />;
}

/** Keeps a page inside the roles whose design includes it. */
export function RequireAppRole({ roles }: { roles: AppRole[] }) {
  const role = useAppRole();
  if (!roles.includes(role)) return <Navigate replace to={homePathFor(role)} />;
  return <Outlet />;
}
