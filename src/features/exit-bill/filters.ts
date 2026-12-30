import { isValidJalaliDate, jalaliToDate } from "@/lib/date";
import type { TableFilterField } from "@/shared/components/TableFilterPanel";
import { cargoLabels, carModelLabels } from "./data";

export const carTypeFilterOptions = Object.entries(carModelLabels).map(([id, label]) => ({ id, label }));
export const cargoTypeFilterOptions = Object.entries(cargoLabels).map(([id, label]) => ({ id, label }));

/** The guard page splits bills by tab, so it has no «وضعیت» field. */
export const guardExitBillFilterFields: readonly TableFilterField[] = [
  { id: "car", label: "نوع خودرو", options: carTypeFilterOptions },
  { id: "cargo", label: "نوع بار", options: cargoTypeFilterOptions },
  { id: "date", label: "تاریخ", type: "date" },
];

export const exitBillSortOptions = [
  { id: "1", label: "جدیدترین" },
  { id: "2", label: "قدیمی‌ترین" },
];

export function exitBillDateRange(value: string | undefined): { from?: number; to?: number } {
  if (!value) return {};
  const [fromText = "", toText = ""] = value.split("|");
  const parse = (text: string) => {
    if (!isValidJalaliDate(text)) return undefined;
    const [jy = 0, jm = 0, jd = 0] = text.split("/").map(Number);
    return jalaliToDate({ jy, jm, jd }).getTime();
  };
  const from = parse(fromText);
  const toDay = parse(toText);
  return { from, to: toDay === undefined ? undefined : toDay + 24 * 60 * 60 * 1000 - 1 };
}
