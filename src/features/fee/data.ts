import {
  wasteRows,
  wastewaterAlertRows,
  type WasteStatus,
  type WastewaterAlertStatus,
} from "@/features/contracts/data";

/** The bills tabs of the bills page: آب و فاضلاب، زباله و نخاله، اخطارهای فاضلاب. */
export const feeTabs = [
  { id: "water", label: "آب و فاضلاب" },
  { id: "waste", label: "زباله و نخاله" },
  { id: "wastewater-alerts", label: "اخطارهای فاضلاب" },
] as const;

export type FeeTabId = (typeof feeTabs)[number]["id"];

/** The bills tabs of the financial manager: آب و فاضلاب، زباله و نخاله. */
export const financialFeeTabs: readonly { id: FeeTabId; label: string }[] = feeTabs.filter(
  (item) => item.id !== "wastewater-alerts",
);

/** `sort` values of `GET /financial/waterSewage/read` (0x01..0x08). */
export const waterSortOptions = [
  { id: "1", label: "مصرف آب: زیاد به کم" },
  { id: "2", label: "مصرف آب: کم به زیاد" },
  { id: "3", label: "مصرف مازاد: زیاد به کم" },
  { id: "4", label: "مصرف مازاد: کم به زیاد" },
  { id: "5", label: "کد تفصیلی: زیاد به کم" },
  { id: "6", label: "کد تفصیلی: کم به زیاد" },
  { id: "7", label: "جدیدترین" },
  { id: "8", label: "قدیمی‌ترین" },
] as const;

/** `sort` values of `GET /financial/garbageWaste/read` (0x01..0x08). */
export const wasteSortOptions = [
  { id: "1", label: "تعداد زباله: زیاد به کم" },
  { id: "2", label: "تعداد زباله: کم به زیاد" },
  { id: "3", label: "تعداد نخاله: زیاد به کم" },
  { id: "4", label: "تعداد نخاله: کم به زیاد" },
  { id: "5", label: "کد تفصیلی: زیاد به کم" },
  { id: "6", label: "کد تفصیلی: کم به زیاد" },
  { id: "7", label: "جدیدترین" },
  { id: "8", label: "قدیمی‌ترین" },
] as const;

/** Branch sizes the water list filters by, as the service expects them (0x01..0x09). */
export const branchSizeOptions = [
  { id: "1", label: "1/2\"" },
  { id: "2", label: "3/4\"" },
  { id: "3", label: "1\"" },
  { id: "4", label: "1 1/4\"" },
  { id: "5", label: "1 1/2\"" },
  { id: "6", label: "2\"" },
  { id: "7", label: "2 1/2\"" },
  { id: "8", label: "3\"" },
  { id: "9", label: "4\"" },
] as const;

/** Status values the water and waste table filters accept. */
export const billTableStatusOptions = [
  { id: "registered", label: "ثبت شده" },
  { id: "approved", label: "تایید شده" },
  { id: "applied", label: "اعمال شده" },
] as const;

/** Yes/no options of the water table filters. */
export const waterBooleanFilterOptions = {
  excess: [
    { id: "true", label: "دارد" },
    { id: "false", label: "ندارد" },
  ],
  reset: [
    { id: "true", label: "ریست شده" },
    { id: "false", label: "نشده" },
  ],
  broken: [
    { id: "true", label: "خراب" },
    { id: "false", label: "سالم" },
  ],
} as const;

/** Items of the status dropdown next to the search field. */
export const billStatusOptions = [
  { id: "notApproved", label: "ثبت شده" },
  { id: "approved", label: "تایید شده" },
] as const;

export type BillStatusFilter = (typeof billStatusOptions)[number]["id"];

export type BillTableStatusId = (typeof billTableStatusOptions)[number]["id"];

export type BillRow = {
  id: number;
  apiId?: string;
  imageId?: string;
  company: string;
  owner?: string;
  ownerNationalId?: string;
  ownerEmployees?: number;
  state?: number;
  isBroken?: boolean;
  isReset?: boolean;
  isFirst?: boolean;
  subscription?: number;
  netSubscription?: number;
  waterCost?: number;
  excessCost?: number;
  humanWaste?: number;
  industrialWaste?: number;
  humanWasteCost?: number;
  industrialWasteCost?: number;
  pollutionFines?: number;
  sewageCost?: number;
  branchSize?: number;
  branchDisplaySize?: string;
  personCount?: number;
  code: string;
  previous: number;
  current: number;
  consumption: number;
  excess: number;
  agent: string;
  alerts: number;
  date: string;
  time: string;
};

/** Rows per page of the bills table; the pager in the design stops at 23 pages. */
export const BILL_PAGE_SIZE = 8;

export const BILL_TOTAL_PAGES = 23;

const COMPANY_NAMES = [
  "شرکت پشم آوران بهینه",
  "شرکت صنایع فلزی آریا",
  "شرکت تولیدی پارس نخ",
  "شرکت پتروشیمی خلیج فارس",
  "شرکت لبنیات دامداران",
  "شرکت کاشی و سرامیک الوند",
  "شرکت پادگستران مفرح نمای ایران",
];

/** Every bill of the sample pager; the first row keeps the values of the design. */
export const billRows: BillRow[] = Array.from(
  { length: BILL_PAGE_SIZE * BILL_TOTAL_PAGES },
  (_, index) => ({
    id: index,
    company: COMPANY_NAMES[index % COMPANY_NAMES.length] ?? COMPANY_NAMES[0]!,
    code: index === 0 ? "7637721121" : String(7637721121 + index),
    previous: 2304,
    current: 23412,
    consumption: 2314,
    excess: 0,
    agent: "مأمور",
    alerts: 3,
    date: "1405/08/17",
    time: "13:51",
  }),
);

export type WasteBillRow = {
  id: number;
  apiId?: string;
  company: string;
  code: string;
  wasteCount: number;
  debrisCount: number;
  wasteCost: number;
  debrisCost: number;
  status: WasteStatus;
  date: string;
};

/** «زباله و نخاله» rows of the bills page: the contract numbers plus the company that owns them. */
export const wasteBillRows: WasteBillRow[] = wasteRows.map((row, index) => ({
  id: index,
  company: COMPANY_NAMES[index % COMPANY_NAMES.length] ?? COMPANY_NAMES[0]!,
  code: "2342212312",
  ...row,
}));

export type AlertBillRow = {
  id: number;
  /** The `_id` the server knows the warn by; sent back when the warn is approved. */
  apiId?: string;
  company: string;
  code: string;
  agent: string;
  description: string;
  status: WastewaterAlertStatus;
  date: string;
};

/** «اخطارهای فاضلاب» rows of the bills page, with the company and contract number columns. */
export const alertBillRows: AlertBillRow[] = wastewaterAlertRows.map((row, index) => ({
  id: index,
  company: COMPANY_NAMES[index % COMPANY_NAMES.length] ?? COMPANY_NAMES[0]!,
  code: "1234567890",
  ...row,
}));

/** Name of each bills tab, as the empty-state message shows it. */
export const billTabLabels = {
  water: "قبض آب و فاضلاب",
  waste: "قبض زباله و نخاله",
  alerts: "اخطار فاضلاب",
} as const;

/** Message for a tab with nothing to show: names the search when one is typed, otherwise the tab. */
export function emptyBillsMessage(label: string, search = "") {
  const term = search.trim();
  return term ? `موردی برای «${term}» در ${label} پیدا نشد.` : `${label} پیدا نشد.`;
}
