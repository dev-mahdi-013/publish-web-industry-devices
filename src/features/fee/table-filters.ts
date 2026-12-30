import { isValidJalaliDate, jalaliToDate } from "@/lib/date";
import type { TableFilterField } from "@/shared/components/TableFilterPanel";
import { billTableStatusOptions, branchSizeOptions, waterBooleanFilterOptions } from "./data";

export type TechnicalTableStatus = "notApproved" | "approved" | "notApplied" | "all";

export const technicalWaterFilterFields: readonly TableFilterField[] = [
  { id: "branch", label: "سایز انشعاب", options: branchSizeOptions },
  { id: "state", label: "وضعیت", options: billTableStatusOptions, required: true },
  { id: "excess", label: "مصرف مازاد", options: waterBooleanFilterOptions.excess },
  { id: "reset", label: "ریست کنتور", options: waterBooleanFilterOptions.reset },
  { id: "broken", label: "خرابی کنتور", options: waterBooleanFilterOptions.broken },
  { id: "date", label: "تاریخ", type: "date" },
];

export const technicalWasteFilterFields: readonly TableFilterField[] = [
  { id: "state", label: "وضعیت", options: billTableStatusOptions, required: true },
  { id: "date", label: "تاریخ", type: "date" },
];

export function statusOfFilter(value: string | undefined): TechnicalTableStatus {
  if (value === "registered") return "notApproved";
  if (value === "approved") return "approved";
  if (value === "applied") return "notApplied";
  return "all";
}

export function stateNumberOfFilter(value: string | undefined) {
  if (value === "registered") return 1;
  if (value === "approved") return 2;
  if (value === "applied") return 3;
  return undefined;
}

export function boolOfFilter(value: string | undefined) {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

export function dateRangeOfFilter(value: string | undefined): { from?: number; to?: number } {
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
