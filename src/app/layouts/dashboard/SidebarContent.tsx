import { NavLink, useLocation } from "react-router";
import { cn } from "@/lib/cn";
import { IndustryBrandLogo } from "@/shared/components/IndustryBrandLogo";
import { navItems, sidebarNavItems } from "./nav-items";
import { UserMenu } from "./UserMenu";

type SidebarContentProps = {
  onNavigate?: () => void;
  onRequestLogout: () => void;
  onRequestSessions: () => void;
};

const itemClassName =
  "flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-[15px] transition-colors";

/** The letter detail page (/office-automation/:id) shows the short three-item menu. */
const LETTER_DETAIL_PATH = /^\/office-automation\/[^/]+$/;

export function SidebarContent({ onNavigate, onRequestLogout, onRequestSessions }: SidebarContentProps) {
  const { pathname } = useLocation();
  const menuItems = LETTER_DETAIL_PATH.test(pathname) ? sidebarNavItems : navItems;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <UserMenu
        onNavigate={onNavigate}
        onRequestLogout={onRequestLogout}
        onRequestSessions={onRequestSessions}
      />

      {/* The menu scrolls on its own, so the brand logo stays pinned at the bottom. */}
      <nav
        aria-label="منوی اصلی"
        className="mt-10 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pe-1"
      >
        {menuItems.map(({ to, label, icon }) => (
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
            end={to === "/"}
            to={to}
            onClick={onNavigate}
          >
            <span className="flex size-[22px] shrink-0 items-center justify-center">{icon}</span>
            <span className="mt-[2px] truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* The mark sits at the start of the sidebar, i.e. its right edge in RTL. */}
      <div className="mt-auto flex justify-start pt-12">
        <IndustryBrandLogo label="" logoClassName="h-24" />
      </div>
    </div>
  );
}
