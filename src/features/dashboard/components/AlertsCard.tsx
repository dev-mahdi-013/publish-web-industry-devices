function AlertIcon() {
  return (
    <svg aria-hidden fill="none" height="32" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="32">
      <circle cx="8" cy="15" r="4" />
      <circle cx="16" cy="15" r="4" />
      <path d="M10 9.5 12 5l2 4.5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg aria-hidden fill="none" height="26" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="26">
      <path d="M4.5 7h15" />
      <path d="M9.5 7V4.8h5V7" />
      <path d="M6.5 7l.9 12.2a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5L17.5 7" />
    </svg>
  );
}

import { useBillsSummary } from "../hooks/useDashboardOverview";

export function AlertsCard() {
  const { summary } = useBillsSummary();
  const warnsTotal = summary?.warnsTotal ?? 0;

  const listRows = [
    { value: warnsTotal.toLocaleString("en-US"), unit: "سبد", label: "اخطار فاضلاب" },
    { value: (summary?.garbageTotal ?? 0).toLocaleString("en-US"), unit: "سبد", label: "سبد نخاله" },
  ];

  return (
    <div className="flex flex-col gap-3">
        {/* Danger tile: icon + label on the right, value on the left */}
        <div className="flex items-center justify-between gap-3 rounded-[22px] bg-(--dash-danger-tint-strong) px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-(--dash-surface) text-(--dash-danger)">
              <AlertIcon />
            </span>
            <span className="text-[13px] font-bold text-(--dash-danger)">اخطار فاضلاب</span>
          </div>
          <span className="text-[14px] leading-none font-bold text-(--dash-danger)">
            {warnsTotal.toLocaleString("en-US")}
          </span>
        </div>

        {/* List */}
        <div className="flex flex-col gap-2.5 rounded-[22px] bg-(--dash-track) p-3">
          {listRows.map((row) => (
            <div
              key={row.label + row.value}
              className="flex items-center justify-between gap-3 rounded-[18px] bg-white px-4 py-2.5"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-(--dash-track) text-(--dash-icon)">
                  <TrashIcon />
                </span>
                <span className="text-[13px] text-foreground">{row.label}</span>
              </div>
              <div className="flex flex-col items-end leading-tight">
                <span className="text-sm font-bold text-foreground">{row.value}</span>
                <span className="text-[10px] text-(--dash-muted) font-bold">{row.unit}</span>
              </div>
            </div>
          ))}
        </div>
    </div>
  );
}
