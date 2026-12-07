import { useState } from "react";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { WidgetIcon } from "@solar-icons/react/linear/widget";
import { Dropdown } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { cn } from "@/lib/cn";
import { singleSelectedKeys } from "@/shared/components/tableSelection";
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
  const titleClass = cn("truncate font-bold", large ? "text-xs md:text-sm" : "text-xs");
  const cityClass = cn(
    "truncate font-normal text-muted",
    large ? "text-xs md:text-sm" : "text-xs",
    singleLine && "ms-4 shrink-0 md:ms-0 md:shrink",
  );

  return (
    <span
      className={cn(
        "flex flex-1 text-start leading-5",
        singleLine ? "items-center md:flex-col md:items-start md:gap-1" : "flex-col gap-1",
      )}
    >
      <span className={titleClass}>{title}</span>
      {subtitle ? <span className={cityClass}>{subtitle}</span> : null}
    </span>
  );
}

export function RoleSwitcher() {
  const profile = useProfile();
  const queryClient = useQueryClient();
  const setActiveRole = useSessionStore((state) => state.setActiveRole);
  const navigate = useNavigate();
  // A doc role picked from the menu. It stays while the header is mounted (it lives across pages).
  const [selectedAppRole, setSelectedAppRole] = useState<AppRole | null>(null);

  const roles = profile.data?.roles ?? [];
  const sessionRole = roles.find((role) => role.id === profile.data?.activeRoleId);
  const sessionAppRole = sessionRole ? appRoleOf(sessionRole) : null;

  // The menu lists every role of the town service docs, even when the user holds only one.
  const activeAppRole: AppRole =
    selectedAppRole ?? (sessionAppRole && sessionAppRole !== "other" ? sessionAppRole : "town-boss");
  const activeOption = TOWN_ROLE_OPTIONS.find((option) => option.appRole === activeAppRole);
  const heldActiveRole = roles.find((role) => appRoleOf(role) === activeAppRole);

  return (
    <Dropdown className="block w-full">
      <Dropdown.Trigger
        aria-label="تغییر نقش"
        className="flex h-[42px] w-full items-center gap-2 rounded-full bg-(--field-muted) ps-1 pe-2 md:h-12 lg:h-[54px] lg:gap-3 lg:ps-1.5 lg:pe-3"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-[10px] bg-white text-foreground md:size-8 lg:size-10">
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
        <Dropdown.Menu
          aria-label="نقش‌ها"
          className="max-h-[min(24rem,70svh)] gap-1 overflow-y-auto p-3"
          disallowEmptySelection
          selectedKeys={singleSelectedKeys(activeAppRole)}
          selectionMode="single"
          onSelectionChange={(keys) => {
            const [appRole] = keys === "all" ? [] : [...keys];
            if (typeof appRole !== "string" || appRole === activeAppRole) return;
            const next = appRole as AppRole;
            setSelectedAppRole(next);
            // When the user really holds the role, switch the session to it so requests use its id.
            const held = roles.find((role) => appRoleOf(role) === next);
            if (held) setActiveRole(held.id);
            // Drop the cache instead of resetting it: resetting refetches the queries of the page being left.
            queryClient.clear();
            // Every role switch lands on the first item of the menu (the dashboard).
            navigate("/");
          }}
        >
          {TOWN_ROLE_OPTIONS.map((option) => {
            const held = roles.find((role) => appRoleOf(role) === option.appRole);
            const subtitle = held ? roleSubtitle(held) : undefined;

            return (
              <Dropdown.Item
                key={option.appRole}
                id={option.appRole}
                className="items-center gap-3 rounded-xl px-3 py-3"
                textValue={[option.title, subtitle].filter(Boolean).join(" ")}
              >
                {({ isSelected }) => (
                  <>
                    <RoleText subtitle={subtitle} title={option.title} />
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
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}