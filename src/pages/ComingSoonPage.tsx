import { useLocation } from "react-router";
import { navItems, safetyAgentNavItems } from "@/app/layouts/dashboard/nav-items";

export function ComingSoonPage() {
  const { pathname } = useLocation();
  const title = [...navItems, ...safetyAgentNavItems].find((item) => item.to === pathname)?.label;

  return (
    <section className="flex min-h-80 flex-col items-center justify-center gap-2 rounded-[28px] border border-[#f0f0f0] bg-white p-6 text-center">
      <h1 className="text-lg font-bold">{title}</h1>
      <p className="text-sm text-muted">این بخش به‌زودی اضافه می‌شود</p>
    </section>
  );
}
