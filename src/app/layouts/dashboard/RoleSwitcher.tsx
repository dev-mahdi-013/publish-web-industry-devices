import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { WidgetIcon } from "@solar-icons/react/linear/widget";
import { Dropdown } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { usePickedRoleStore } from "@/shared/stores/picked-role.store";
import { unpinDeputyMenu } from "./deputy-menu";
import { technicalAgentHomePath } from "./nav-items";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { cn } from "@/lib/cn";
import { singleSelectedKeys } from "@/shared/components/tableSelection";
import { ThinScrollMenu } from "@/shared/components/ThinScrollMenu";
import { findProvince } from "@/shared/data/provinces";
import { useProfile } from "@/shared/profile/hooks/useProfile";
import {
  appRoleOf,
  roleAssociationNameOf,
  TOWN_ROLE_OPTIONS,
  type AppRole,
} from "@/shared/profile/roles";
import type { UserRole } from "@/shared/profile/types";

/** Roles of the province head office: they are not tied to a town or a company. */
const PROVINCE_SCOPED_ROLES: ReadonlySet<AppRole> = new Set<AppRole>([
  "province-boss",
  "poll-manager",
  "poll-registerer",
  "lands-agent",
  "province-secretariat",
]);

/** Roles of one industrial unit: they belong to a company, not a town. */
const COMPANY_SCOPED_ROLES: ReadonlySet<AppRole> = new Set<AppRole>(["ceo", "secretary"]);

/**
 * Second line of the role: the company for company roles, the town for town roles and the
 * province for the head-office roles, as the service docs describe each role's scope.
 */
function roleSubtitle(role: UserRole) {
  const appRole = appRoleOf(role);
  const scoped = COMPANY_SCOPED_ROLES.has(appRole) ? role.companyName : role.townName;

  if (scoped?.trim()) return scoped.trim();
  if (PROVINCE_SCOPED_ROLES.has(appRole)) return findProvince(role.province)?.name;
  return roleAssociationNameOf(role) ?? (role.chamberName?.trim() || findProvince(role.province)?.name);
}

type RoleTextProps = {
  title: string;
  subtitle?: string;
  large?: boolean;
  singleLine?: boolean;
};

function RoleText({ title, subtitle, large, singleLine }: RoleTextProps) {
  const titleClass = cn("truncate font-bold", large ? "text-[11px] md:text-sm" : "text-[10px] md:text-xs");
  const cityClass = cn(
    "truncate font-normal text-muted",
    large ? "text-[10px] md:text-sm" : "text-[9px] md:text-xs",
    singleLine && "shrink-0",
  );

  return (
    <span
      className={cn(
        "flex flex-1 text-start leading-5",
        singleLine ? "flex-col items-start gap-0 sm:gap-1" : "flex-col gap-0 sm:gap-1",
      )}
    >
      <span className={titleClass}>{title}</span>
      {subtitle ? <span className={cityClass}>{subtitle}</span> : null}
    </span>
  );
}

type RoleMenuItem = {
  key: string;
  appRole: AppRole;
  title: string;
  subtitle: string | undefined;
  roleId: string | undefined;
};

export function RoleSwitcher() {
  const profile = useProfile();
  const queryClient = useQueryClient();
  const setActiveRole = useSessionStore((state) => state.setActiveRole);
  const navigate = useNavigate();
  // A doc role picked from the menu; the sidebar and the route guards read it too.
  const selectedAppRole = usePickedRoleStore((state) =>
    state.phone === profile.data?.phone ? state.appRole : null,
  );

  const roles = profile.data?.roles ?? [];
  const sessionRole = roles.find((role) => role.id === profile.data?.activeRoleId);
  const sessionAppRole = sessionRole ? appRoleOf(sessionRole) : null;

  // The menu lists every role of the town service docs, even when the user holds only one.
  const visibleRoleOptions = TOWN_ROLE_OPTIONS.filter((option) => {
    if (option.appRole !== "secretary" && option.appRole !== "town-deputy") return true;
    return roles.some((role) => appRoleOf(role) === option.appRole);
  });
  // A role the user holds more than once (for example in two towns) gets one menu item per role.
  const roleMenuItems: RoleMenuItem[] = visibleRoleOptions.flatMap((option): RoleMenuItem[] => {
    const heldRoles = roles.filter((role) => appRoleOf(role) === option.appRole);
    if (heldRoles.length === 0) {
      return [{ key: option.appRole, appRole: option.appRole, title: option.title, subtitle: undefined, roleId: undefined }];
    }
    return heldRoles.map((role) => ({
      key: role.id,
      appRole: option.appRole,
      title: option.title,
      subtitle: roleSubtitle(role),
      roleId: role.id,
    }));
  });
  const activeAppRole: AppRole =
    selectedAppRole ?? (sessionAppRole && sessionAppRole !== "other" ? sessionAppRole : "town-boss");
  const activeOption = visibleRoleOptions.find((option) => option.appRole === activeAppRole);
  const heldActiveRole =
    (sessionRole && appRoleOf(sessionRole) === activeAppRole ? sessionRole : undefined) ??
    roles.find((role) => appRoleOf(role) === activeAppRole);
  const activeKey =
    roleMenuItems.find((item) => item.appRole === activeAppRole && item.roleId === heldActiveRole?.id)?.key ??
    roleMenuItems.find((item) => item.appRole === activeAppRole)?.key ??
    activeAppRole;

  return (
    <Dropdown className="block w-full">
      <Dropdown.Trigger
        aria-label="تغییر نقش"
        className="flex h-[54px] w-full items-center gap-2 rounded-[24px] bg-(--field-muted) ps-2 pe-2 md:h-[60px] lg:gap-3"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-foreground md:size-8 lg:size-10">
          <WidgetIcon className="size-[18px] md:size-5 lg:size-[22px]" />
        </span>
        <RoleText
          large
          singleLine
          subtitle={heldActiveRole ? roleSubtitle(heldActiveRole) : undefined}
          title={activeOption?.title ?? "نقش"}
        />
        <AltArrowLeftIcon className="ms-auto size-4 shrink-0" strokeWidth={2} />
      </Dropdown.Trigger>

      <Dropdown.Popover
        className="w-(--trigger-width) max-w-[calc(100svw-2rem)] rounded-[20px] shadow-(--box-shadow) md:min-w-60"
        offset={8}
        placement="bottom start"
      >
        <ThinScrollMenu
          aria-label="نقش‌ها"
          className="max-h-[min(24rem,70svh)] gap-1 overflow-y-auto p-3"
          disallowEmptySelection
          selectedKeys={singleSelectedKeys(activeKey)}
          selectionMode="single"
          onSelectionChange={(keys) => {
            const [key] = keys === "all" ? [] : [...keys];
            if (typeof key !== "string" || key === activeKey) return;
            const item = roleMenuItems.find((option) => option.key === key);
            if (!item) return;
            const next = item.appRole;
            usePickedRoleStore.setState({ appRole: next, phone: profile.data?.phone ?? null });
            // When the user really holds the role, switch the session to it so requests use its id.
            const held = item.roleId
              ? roles.find((role) => role.id === item.roleId)
              : roles.find((role) => appRoleOf(role) === next);
            unpinDeputyMenu();
            if (held) setActiveRole(held.id);
            // Drop the cache instead of resetting it: resetting refetches the queries of the page being left.
            queryClient.clear();
            // Every role switch lands on the first item of the top menu.
            navigate(
              next === "town-secretariat"
                ? "/office-correspondence"
                : held?.townDeputyHaveAccess === true || next === "town-deputy"
                  ? "/deputy-correspondence"
                  : next === "companies-registerer"
                    ? "/company-units"
                    : next === "lands-agent"
                      ? "/contract-registration"
                      : next === "technical-manager"
                        ? "/technical-dashboard"
                        : next === "guard"
                          ? "/guard-dashboard"
                        : next === "guard-agent"
                          ? "/guard-exit-bills"
                        : next === "technical-agent"
                          ? technicalAgentHomePath(
                              held?.accessTechnicalDepartments ??
                                useSessionStore.getState().session?.user.accessTechnicalDepartments ??
                                [],
                            )
                        : "/",
            );
          }}
        >
          {roleMenuItems.map((item) => {
            return (
              <Dropdown.Item
                key={item.key}
                id={item.key}
                className="items-center gap-2 rounded-xl px-1 py-5 md:px-3 md:py-7"
                textValue={[item.title, item.subtitle].filter(Boolean).join(" ")}
              >
                {({ isSelected }) => (
                  <>
                    <RoleText subtitle={item.subtitle} title={item.title} />
                    <span
                      aria-hidden
                      className={
                        isSelected
                          ? "ms-auto size-4 shrink-0 rounded-full border-[5.5px] border-accent bg-white transition-[border-width] duration-150"
                          : "ms-auto size-4 shrink-0 rounded-full border-0 border-accent bg-(--panel-border) transition-[border-width] duration-150"
                      }
                    />
                  </>
                )}
              </Dropdown.Item>
            );
          })}
        </ThinScrollMenu>
      </Dropdown.Popover>
    </Dropdown>
  );
}