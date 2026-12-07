import { useState } from "react";
import { cn } from "@/lib/cn";
import {
  jalaliMonthGrid,
  type JalaliParts,
  persianMonthName,
  persianWeekdays,
  shiftJalaliMonth,
  toJalali,
} from "@/lib/date";
import { toPersianDigits } from "@/lib/digits";
import { DashboardCard } from "./DashboardCard";

const today = toJalali(new Date());
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

export function CalendarCard() {
  const [view, setView] = useState({ jy: today.jy, jm: today.jm });
  // The selected day starts as today and moves to whatever day the user presses.
  const [selected, setSelected] = useState<JalaliParts>(today);
  const [isMonthsOpen, setMonthsOpen] = useState(false);

  const cells = jalaliMonthGrid(view.jy, view.jm);
  const isSelected = (day: number) =>
    selected.jy === view.jy && selected.jm === view.jm && selected.jd === day;

  const goToMonth = (delta: number) => {
    setMonthsOpen(false);
    setView((current) => shiftJalaliMonth(current.jy, current.jm, delta));
  };

  const changeYear = (delta: number) => {
    setView((current) => ({ ...current, jy: current.jy + delta }));
  };

  return (
    <DashboardCard className="h-full">
      <div className="relative mb-8 xl:mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              aria-label="ماه بعد"
              className="flex size-7 items-center justify-center rounded-full text-black hover:bg-(--field-muted)"
              type="button"
              onClick={() => goToMonth(1)}
            >
              <svg aria-hidden fill="none" height="14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24" width="14">
                <path d="m10 5 7 7-7 7" />
              </svg>
            </button>
            <button
              aria-label="ماه قبل"
              className="flex size-7 items-center justify-center rounded-full text-black hover:bg-(--field-muted)"
              type="button"
              onClick={() => goToMonth(-1)}
            >
              <svg aria-hidden fill="none" height="14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24" width="14">
                <path d="m14 5-7 7 7 7" />
              </svg>
            </button>
          </div>

          <button
            aria-expanded={isMonthsOpen}
            aria-label="انتخاب ماه"
            className="flex items-center gap-1.5 rounded-full py-1 ps-2 pe-1 text-[14px] font-bold text-(--dash-calendar-month) transition-colors hover:bg-(--field-muted)"
            type="button"
            onClick={() => setMonthsOpen((open) => !open)}
          >
            <svg
              aria-hidden
              className={cn("text-black transition-transform", isMonthsOpen && "rotate-90")}
              fill="none"
              height="13"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              width="13"
            >
              <path d="M9 6l6 6-6 6" />
            </svg>
            {persianMonthName(view.jm)} {toPersianDigits(view.jy)}
          </button>
        </div>

        {isMonthsOpen && (
          <>
            <button
              aria-label="بستن انتخاب ماه"
              className="fixed inset-0 z-10 cursor-default"
              tabIndex={-1}
              type="button"
              onClick={() => setMonthsOpen(false)}
            />

            <div className="absolute end-0 start-0 top-[calc(100%+8px)] z-20 rounded-[18px] border border-(--dash-border) bg-white p-3 shadow-[0_10px_30px_rgba(16,24,40,0.12)]">
              <div className="mb-2 flex items-center justify-between">
                <button
                  aria-label="سال بعد"
                  className="flex size-7 items-center justify-center rounded-full text-black hover:bg-(--field-muted)"
                  type="button"
                  onClick={() => changeYear(1)}
                >
                  <svg aria-hidden fill="none" height="13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24" width="13">
                    <path d="m10 5 7 7-7 7" />
                  </svg>
                </button>
                <span className="text-[13px] font-bold text-foreground">{toPersianDigits(view.jy)}</span>
                <button
                  aria-label="سال قبل"
                  className="flex size-7 items-center justify-center rounded-full text-black hover:bg-(--field-muted)"
                  type="button"
                  onClick={() => changeYear(-1)}
                >
                  <svg aria-hidden fill="none" height="13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24" width="13">
                    <path d="m14 5-7 7 7 7" />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {MONTHS.map((month) => {
                  const isActive = view.jm === month;
                  return (
                    <button
                      className={cn(
                        "rounded-[10px] py-2 text-[12px] transition-colors",
                        isActive
                          ? "bg-(--dash-accent) font-bold text-white"
                          : "text-(--dash-calendar-month) hover:bg-(--field-muted)",
                      )}
                      key={month}
                      type="button"
                      onClick={() => {
                        setView((current) => ({ ...current, jm: month }));
                        setMonthsOpen(false);
                      }}
                    >
                      {persianMonthName(month)}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-7 gap-y-2 pb-8 text-center xl:gap-y-1">
        {persianWeekdays.map((weekday) => (
          <span
            className={cn(
              "pb-5 text-[11px] font-bold",
              weekday === "ج" ? "text-(--dash-calendar-weekday)" : "text-black",
            )}
            key={weekday}
          >
            {weekday}
          </span>
        ))}

        {cells.map((cell, index) => {
          const active = cell.inMonth && isSelected(cell.day);

          return (
            <div className="flex items-center justify-center" key={`${cell.inMonth ? "in" : "out"}-${cell.day}-${index}`}>
              {cell.inMonth ? (
                <button
                  aria-label={toPersianDigits(cell.day)}
                  aria-pressed={active}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full text-[12px] transition-colors xl:size-6",
                    active ? "bg-(--dash-accent) font-bold text-white" : "text-(--dash-calendar-day) hover:bg-(--field-muted)",
                  )}
                  type="button"
                  onClick={() => setSelected({ jy: view.jy, jm: view.jm, jd: cell.day })}
                >
                  {toPersianDigits(cell.day)}
                </button>
              ) : (
                <span className="flex size-8 items-center justify-center text-[12px] text-(--dash-day-outside) xl:size-6">
                  {toPersianDigits(cell.day)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
}
