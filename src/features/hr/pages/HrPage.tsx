import { AgentsPanel } from "../components/AgentsPanel";

export function HrPage() {
  return (
    <div className="flex flex-col gap-5 pb-6">
      <section className="rounded-[26px] bg-(--dash-panel-surface) p-4 lg:p-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-body font-bold text-(--dash-ink)">مدیریت منابع انسانی</h1>
          <p className="text-caption text-(--dash-muted)">مامورین هر نقش را مدیریت کنید.</p>
        </header>

        <div className="mt-4">
          <AgentsPanel />
        </div>
      </section>
    </div>
  );
}
