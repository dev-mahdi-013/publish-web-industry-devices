import { useQueryClient } from "@tanstack/react-query";
import { NavLink } from "react-router";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useActiveRole } from "@/features/office-automation/hooks/useOfficeLetters";
import { cn } from "@/lib/cn";
import { IndustryBrandLogo } from "@/shared/components/IndustryBrandLogo";
import { appRoleOf } from "@/shared/profile/roles";
import type { UserRole } from "@/shared/profile/types";
import { usePickedRoleStore } from "@/shared/stores/picked-role.store";
import { pinDeputyMenu, pinnedDeputyRoleId } from "./deputy-menu";
import {
  FactoryIcon,
  landsAgentNavItems,
  navItems,
  OfficeCorrespondenceIcon,
  townDeputyNavItems,
} from "./nav-items";
import { UserMenu } from "./UserMenu";

type SidebarContentProps = {
  onNavigate?: () => void;
  onRequestLogout: () => void;
  onRequestSessions: () => void;
};

const itemClassName =
  "flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-[15px] transition-colors";

export function SidebarContent({ onNavigate, onRequestLogout, onRequestSessions }: SidebarContentProps) {
  const { role } = useActiveRole();
  const session = useSessionStore((state) => state.session);
  const activeRoleId = useSessionStore((state) => state.activeRoleId);
  const setActiveRole = useSessionStore((state) => state.setActiveRole);
  const queryClient = useQueryClient();

  // The town secretariat has its own copy of the correspondence page.
  const isTownSecretariat = appRoleOf(role) === "town-secretariat";

  const roles = session?.user.roles ?? [];
  const deputyRole = roles.find((item) => appRoleOf(item) === "town-deputy");
  const bossRole = roles.find((item) => appRoleOf(item) === "town-boss");
  const registererRole = roles.find((item) => appRoleOf(item) === "companies-registerer");
  // The deputy menu stays on screen for the whole time the deputy works in it.
  const isDeputyMenu =
    !!deputyRole &&
    (appRoleOf(role) === "town-deputy" || pinnedDeputyRoleId() === deputyRole.id);
  // The contract registration agent gets the same menu, with the contracts entry on the new design.
  const isLandsAgent = appRoleOf(role) === "lands-agent";
  const pickedRole = usePickedRoleStore((state) =>
    state.phone === session?.user.phone ? state.appRole : null,
  );
  const isCompaniesRegisterer = (pickedRole ?? appRoleOf(role)) === "companies-registerer";
  // Only the company verification agent (and the deputy) use the deputy layout.
  const useDeputyLayout = isDeputyMenu || isCompaniesRegisterer;
  const items = isDeputyMenu
    ? townDeputyNavItems
    : isLandsAgent
      ? landsAgentNavItems
      : isCompaniesRegisterer
        ? [
            ...navItems,
            { to: "/company-units", label: "واحدهای صنعتی", icon: <FactoryIcon /> },
          ]
        : navItems;
  // Top entries: industrial unit and administrative correspondence.
  const topRoutes = isCompaniesRegisterer
    ? new Set(["/company-units", "/office-automation"])
    : new Set(["/industrial-units", "/office-automation"]);
  const topEntries = !isDeputyMenu && useDeputyLayout
    ? items
        .filter((item) => topRoutes.has(item.to))
        .map((item) => ({
          ...item,
          label:
            item.to === "/industrial-units" || item.to === "/company-units"
              ? "واحد صنعتی"
              : "مکاتبات اداری",
          to: item.to === "/office-automation" ? "/deputy-correspondence" : item.to,
        }))
    : [];
  // Grey panel entries: everything except the top entries.
  const panelItems = isDeputyMenu
    ? items
    : useDeputyLayout
      ? items.filter(
          (item) => item.to !== "/office-automation" && item.to !== "/company-units",
        )
      : items;
  // The deputy menu stays on screen while its entries act as a role: the town boss for the entries,
  // the deputy itself for «مکاتبات اداری», which is the deputy's own page.
  const actAs = (target: UserRole | undefined) => {
    if (!deputyRole || !target) return;
    pinDeputyMenu(deputyRole.id);
    if (target.id === activeRoleId) return;
    setActiveRole(target.id);
    // Drop the cached data so the page reads it again with the new role.
    queryClient.clear();
  };

  const navLinks = panelItems.map(({ to, label, icon }) => {
    const href = isTownSecretariat && to === "/office-automation" ? "/office-correspondence" : to;

    return (
      <NavLink
        key={to}
        className={({ isActive }) =>
          cn(
            itemClassName,
            isActive
              ? "bg-white font-bold text-foreground shadow-[0_2px_10px_rgba(0,0,0,0.07)]"
              : "font-normal text-(--sidebar-muted) hover:bg-white/70",
          )
        }
        end={href === "/"}
        to={href}
        onClick={() => {
          if (isDeputyMenu) actAs(bossRole ?? deputyRole);
          else if (isCompaniesRegisterer && bossRole && bossRole.id !== activeRoleId) {
            setActiveRole(bossRole.id);
            queryClient.clear();
          }
          onNavigate?.();
        }}
      >
        <span className="flex size-[22px] shrink-0 items-center justify-center">{icon}</span>
        <span className="mt-[2px] truncate">{label}</span>
      </NavLink>
    );
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <UserMenu
        onNavigate={onNavigate}
        onRequestLogout={onRequestLogout}
        onRequestSessions={onRequestSessions}
      />

      {useDeputyLayout ? (
        <>
          {/* Top entries: deputy has its own correspondence page; the default menu shows industrial unit + correspondence. */}
          <div className="mt-8 flex flex-col gap-2">
            {isDeputyMenu ? (
              <NavLink
                className={({ isActive }) =>
                  cn(
                    itemClassName,
                    "font-bold text-foreground",
                    isActive ? "bg-white shadow-[0_2px_10px_rgba(0,0,0,0.07)]" : "hover:bg-white/70",
                  )
                }
                to="/deputy-correspondence"
                onClick={() => {
                  actAs(deputyRole);
                  onNavigate?.();
                }}
              >
                <span className="flex size-[22px] shrink-0 items-center justify-center">
                  <OfficeCorrespondenceIcon />
                </span>
                <span className="mt-[2px] truncate">مکاتبات اداری</span>
              </NavLink>
            ) : (
              topEntries.map(({ to, label, icon }) => {
                const href =
                  isTownSecretariat && to === "/office-automation"
                    ? "/office-correspondence"
                    : to;
                return (
                  <NavLink
                    key={to}
                    className={({ isActive }) =>
                      cn(
                        itemClassName,
                        "font-bold text-foreground",
                        isActive ? "bg-white shadow-[0_2px_10px_rgba(0,0,0,0.07)]" : "hover:bg-white/70",
                      )
                    }
                    end={href === "/"}
                    to={href}
                    onClick={() => {
                      if (
                        isCompaniesRegisterer &&
                        registererRole &&
                        registererRole.id !== activeRoleId
                      ) {
                        setActiveRole(registererRole.id);
                        queryClient.clear();
                      }
                      onNavigate?.();
                    }}
                  >
                    <span className="flex size-[22px] shrink-0 items-center justify-center">{icon}</span>
                    <span className="mt-[2px] truncate">{label}</span>
                  </NavLink>
                );
              })
            )}
          </div>

          <nav
            aria-label="منوی اصلی"
            className="mt-6 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-[24px] bg-[#EFEFF0] p-3"
          >
            <div className="flex items-center gap-2 px-3 pb-2 pt-1 text-[14px] text-[#000000]">
              <span className="size-1.5 shrink-0 rounded-full bg-[#000000]" />
              <span className="truncate">دسترسی مدیریت شهرک</span>
            </div>
            {navLinks}
          </nav>
        </>
      ) : (
        /* The menu scrolls on its own, so the brand logo stays pinned at the bottom. */
        <nav
          aria-label="منوی اصلی"
          className="mt-10 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pe-1"
        >
          {navLinks}
        </nav>
      )}

      {/* The mark sits at the start of the sidebar, i.e. its right edge in RTL. */}
      <div className="mt-auto flex justify-start pt-12">
        <IndustryBrandLogo label="" logoClassName="h-24" />
      </div>
    </div>
  );
}
