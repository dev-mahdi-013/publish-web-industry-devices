import type { StatusTone } from "@/shared/components/StatusChip";

export type Contract = {
  code: string;
  accountingCode?: string;
  area: number;
  owner: string;
  /** null when the account has no balance at all. */
  balance: number | null;
  /** How old the balance is, e.g. «3 روز 12 ساعت». */
  balanceAge?: string;
  access: { label: string; tone: "success" | "danger" };
  shares: number;
  /** When the negative balance started (ms epoch); null when the account is not in debt. */
  debtSince?: number | null;
  /** When the access limit ends (ms epoch); null when there is no limit. */
  limitEndsAt?: number | null;
  /** The reason written for the access limit. */
  limitReason?: string;
  /** Water branches of the land: display size and permitted volume. */
  branches?: ContractShare[];
  /** Size of the branch the contract belongs to, as the service sends it (e.g. 1.25). */
  branchSize?: number;
  /** Display size of the branch the contract belongs to (e.g. "1 1/4\""). */
  branchDisplaySize?: string;
  /** National id and staff count of the owner company. */
  ownerNationalId?: string;
  ownerEmployees?: number;
};

export type ContractShare = { size: string; volume: string; personCount?: number; branchDisplaySize?: string; branchSize?: number };

export type LedgerRow = {
  id: number;
  origin: string;
  description: string;
  allocated: number | null;
  date: string;
  balance: number;
  amount: number;
  direction: "in" | "out";
};

export const contractTabs = [
  { id: "companies", label: "شرکت‌ها" },
  { id: "ledger", label: "گردش حساب" },
  { id: "payments", label: "پرداخت‌های انجام شده" },
  { id: "invoices", label: "فاکتورها" },
  { id: "water", label: "آب و فاضلاب" },
  { id: "waste", label: "زباله و نخاله" },
  { id: "wastewater-alerts", label: "اخطارهای فاضلاب" },
] as const;

export type ContractTabId = (typeof contractTabs)[number]["id"];

const SAMPLE_OWNER = "شرکت پادگستران مفرح نمای ایران";

const OWNERS = [
  SAMPLE_OWNER,
  "شرکت صنایع فلزی آریا",
  "شرکت تولیدی پارس نخ",
  "شرکت پتروشیمی خلیج فارس",
  "شرکت لبنیات دامداران",
  "شرکت کاشی و سرامیک الوند",
];

/** Rows per contracts page, both in the desktop pager and in the mobile scroll feed. */
export const CONTRACT_PAGE_SIZE = 8;

/** The pager in the design stops at 23 pages. */
export const CONTRACT_TOTAL_PAGES = 23;

/** Every contract of the sample pager; the first page keeps the rows of the design. */
export const allContracts: Contract[] = Array.from(
  { length: CONTRACT_PAGE_SIZE * CONTRACT_TOTAL_PAGES },
  (_, index) => {
    const variant = index % 3;
    const isFirstPage = index < CONTRACT_PAGE_SIZE;
    return {
      code: isFirstPage ? "12345678" : String(12345679 + index),
      area: isFirstPage ? 12000 : 2400 + ((index * 700) % 12000),
      owner: isFirstPage ? SAMPLE_OWNER : (OWNERS[index % OWNERS.length] ?? SAMPLE_OWNER),
      balance: variant === 2 ? null : variant === 0 ? -24231122 : 24231122,
      balanceAge: variant === 0 ? "3 روز 12 ساعت" : undefined,
      access:
        variant === 2
          ? { label: "3 روز 12 ساعت", tone: "danger" }
          : { label: "مدارک", tone: "success" },
      shares: 3,
    };
  },
);

export const contractSummary = {
  shares: [
    { size: '1 1/2"', volume: "20000 m³" },
    { size: '1 3/4"', volume: "20000 m³" },
    { size: '1/2"', volume: "200 m³" },
    { size: '1"', volume: "11000 m³" },
    { size: '2"', volume: "490 m³" },
  ] satisfies ContractShare[],
  limit: "3 روز 12 ساعت",
  debtAge: "3 روز 12 ساعت",
  debtReason: "به علت طولانی شدن زمان بدهکاری و عدم پرداخت بدهی فاکتور شده.",
};

export const ledgerRows: LedgerRow[] = [
  {
    id: 1,
    origin: "توسط مالی",
    description: "پرداخت نقدی شارژ",
    allocated: 60222303,
    date: "1502/12/31",
    balance: 13421212,
    amount: 12231204,
    direction: "in",
  },
  {
    id: 2,
    origin: "صدور فاکتور",
    description: "فاکتور 48172481",
    allocated: null,
    date: "1502/12/31",
    balance: 13421212,
    amount: 12231204,
    direction: "out",
  },
  {
    id: 3,
    origin: "رسید پرداخت",
    description: "-------",
    allocated: null,
    date: "1502/12/31",
    balance: 13421212,
    amount: 12231204,
    direction: "out",
  },
  {
    id: 4,
    origin: "دریافت پرداخت",
    description: "823649283749",
    allocated: 70222303,
    date: "1502/12/31",
    balance: 13421212,
    amount: 12231204,
    direction: "in",
  },
  {
    id: 5,
    origin: "رسید پرداخت",
    description: "-------",
    allocated: null,
    date: "1502/12/31",
    balance: 13421212,
    amount: 12231204,
    direction: "out",
  },
  {
    id: 6,
    origin: "رسید پرداخت",
    description: "-------",
    allocated: null,
    date: "1502/12/31",
    balance: 13421212,
    amount: 12231204,
    direction: "out",
  },
  {
    id: 7,
    origin: "دریافت پرداخت",
    description: "823649283749",
    allocated: 70222303,
    date: "1502/12/31",
    balance: 13421212,
    amount: 12231204,
    direction: "in",
  },
  {
    id: 8,
    origin: "رسید پرداخت",
    description: "-------",
    allocated: null,
    date: "1502/12/31",
    balance: 13421212,
    amount: 12231204,
    direction: "out",
  },
];

export type ContractCompany = {
  name: string;
  manager: string;
  personnel: string;
  type: string;
  /** «کاربری» of the company on this land, from industrialUse. */
  usage?: string;
  nationalId: string;
  /** «مالک» or «مستأجر» for a company party to this land; absent otherwise. */
  status?: { label: string; tone: "success" | "info" };
};

/** The companies party to a contract, listed in its «شرکت‌ها» tab. */
export const contractCompanies: ContractCompany[] = [
  {
    name: "Tesla",
    manager: "محمد حسین محمدی",
    personnel: "40 نفر",
    type: "حقوقی",
    nationalId: "0872551231",
    status: { label: "مالک", tone: "success" },
  },
  {
    name: "Tesla",
    manager: "محمد حسین محمدی",
    personnel: "40 نفر",
    type: "حقوقی",
    nationalId: "0872551231",
    status: { label: "مستاجر", tone: "info" },
  },
  {
    name: "Tesla",
    manager: "محمد حسین محمدی",
    personnel: "40 نفر",
    type: "حقوقی",
    nationalId: "0872551231",
    status: { label: "مستاجر", tone: "info" },
  },
  {
    name: "Tesla",
    manager: "محمد حسین محمدی",
    personnel: "40 نفر",
    type: "حقوقی",
    nationalId: "0872551231",
    status: { label: "مالک", tone: "success" },
  },
  {
    name: "Tesla",
    manager: "محمد حسین محمدی",
    personnel: "40 نفر",
    type: "حقوقی",
    nationalId: "0872551231",
    status: { label: "مالک", tone: "success" },
  },
  {
    name: "Tesla",
    manager: "محمد حسین محمدی",
    personnel: "40 نفر",
    type: "حقوقی",
    nationalId: "0872551231",
    status: { label: "مستاجر", tone: "info" },
  },
];

export const invoiceTable = {
  columns: ["شماره فاکتور", "مبلغ فاکتور", "تاریخ صدور", "تاریخ سررسید", "وضعیت"],
  rows: [
    ["48172481", "60,222,303 ریال", "1404/03/12", "1404/04/12", "پرداخت شده"],
    ["48172482", "24,231,122 ریال", "1404/05/02", "1404/05/02", "پرداخت نشده"],
    ["48172483", "12,231,204 ریال", "1404/06/19", "1404/07/19", "پرداخت شده"],
    ["48172484", "8,420,000 ریال", "1404/07/03", "1404/08/03", "در انتظار تایید"],
    ["48172485", "36,900,500 ریال", "1404/08/11", "1404/09/11", "پرداخت نشده"],
    ["48172486", "5,120,000 ریال", "1404/09/28", "1404/10/28", "پرداخت شده"],
  ],
};

export type InvoiceStatus = "settling" | "settled" | "unpaid";

export type InvoiceAdjustment = {
  description: string;
  date: string;
  amount: number;
  by: string;
};

export type InvoiceRow = {
  subject: string;
  amount: number;
  paid: number;
  status: InvoiceStatus;
  settledAt: string;
  period: number;
  createdAt: string;
  payments: number;
  /** Real payment entries from the town service (optional). */
  paymentList?: { amount: number; date: string }[];
  /** Adjustments applied to the invoice (optional). */
  adjustments?: InvoiceAdjustment[];
  /** Town invoice id, used for the print endpoint (optional). */
  invoiceId?: string;
  /** Short invoice number used by wallet transactions of type InvoiceAdjustment. */
  shortId?: string;
  /** Land the invoice belongs to, needed by the print endpoint. */
  landId?: string;
};

/** Rows of the «فاکتورها» tab. */
export const invoiceRows: InvoiceRow[] = [
  {
    subject: "شارژ و نگهداری",
    amount: 12231204,
    paid: 13421212,
    status: "settling",
    settledAt: "1403/05/21",
    period: 6,
    createdAt: "1403/05/21",
    payments: 21,
  },
  {
    subject: "شارژ و نگهداری",
    amount: 12231204,
    paid: 13421212,
    status: "settled",
    settledAt: "1403/05/21",
    period: 6,
    createdAt: "1403/05/21",
    payments: 21,
  },
  {
    subject: "شارژ و نگهداری",
    amount: 12231204,
    paid: 13421212,
    status: "unpaid",
    settledAt: "1403/05/21",
    period: 6,
    createdAt: "1403/05/21",
    payments: 21,
  },
  {
    subject: "شارژ و نگهداری",
    amount: 12231204,
    paid: 13421212,
    status: "settling",
    settledAt: "1403/05/21",
    period: 6,
    createdAt: "1403/05/21",
    payments: 21,
  },
  {
    subject: "شارژ و نگهداری",
    amount: 12231204,
    paid: 13421212,
    status: "settling",
    settledAt: "1403/05/21",
    period: 6,
    createdAt: "1403/05/21",
    payments: 21,
  },
  {
    subject: "شارژ و نگهداری",
    amount: 12231204,
    paid: 13421212,
    status: "settled",
    settledAt: "1403/05/21",
    period: 6,
    createdAt: "1403/05/21",
    payments: 21,
  },
  {
    subject: "شارژ و نگهداری",
    amount: 12231204,
    paid: 13421212,
    status: "settled",
    settledAt: "1403/05/21",
    period: 6,
    createdAt: "1403/05/21",
    payments: 21,
  },
];

export type PayReceiptStatus = "pending" | "approved" | "rejected";

export const payReceiptStatusStyles: Record<PayReceiptStatus, { label: string; tone: StatusTone }> = {
  pending: { label: "در انتظار تایید", tone: "amber" },
  approved: { label: "تایید شده", tone: "success" },
  rejected: { label: "رد شده", tone: "danger" },
};

export type PayReceiptRow = {
  id: string;
  landId: string;
  landCode: string;
  senderName: string;
  bank: string;
  trackingNum: string;
  status: PayReceiptStatus;
  amount: number | null;
  sentAt: string;
  approvedAt: string;
  imageId?: string;
};

export type WaterStatus = "registered" | "approved" | "notApplied";

/** «وضعیت» of a meter reading, taken from the reading's state (1 ثبت شده, 2 تایید شده, 3 اعمال شده). */
export const waterStatusByState: Record<number, WaterStatus> = {
  1: "registered",
  2: "approved",
  3: "notApplied",
};

/** «وضعیت» labels of the water readings, shared by the readings table and its dialog. */
export const waterStatusStyles: Record<WaterStatus, { label: string; tone: StatusTone }> = {
  registered: { label: "ثبت شده", tone: "accent" },
  approved: { label: "تایید شده", tone: "success" },
  notApplied: { label: "اعمال شده", tone: "neutral" },
};

export type WaterRow = {
  owner?: string;
  ownerNationalId?: string;
  ownerEmployees?: number;
  previous: number;
  current: number;
  consumption: number;
  excess: number;
  agent: string;
  status: WaterStatus;
  alerts: number;
  date: string;
  time: string;
  /** Meter details of the reading, shown in the «مشاهده کنتور» dialog. */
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
  state?: number;
  /** File name of the meter photo; the backend returns its url. */
  imageId?: string;
  /** Branch size of the land this reading belongs to, as the service sends it (e.g. 1.25). */
  branchSize?: number;
  /** Display size of the branch this reading belongs to (e.g. "1 1/4\""). */
  branchDisplaySize?: string;
  /** Person count of the branch this reading belongs to. */
  personCount?: number;
};

/** Rows of the «آب و فاضلاب» tab: the pager in the design stops at 23 pages of 7 rows. */
export const waterRows: WaterRow[] = Array.from({ length: 7 * 23 }, () => ({
  previous: 2304,
  current: 23412,
  consumption: 2314,
  excess: 0,
  agent: "مأمور",
  status: "registered" as const,
  alerts: 3,
  date: "1405/08/17",
  time: "13:51",
}));

export const waterTable = {
  columns: ["دوره", "مصرف", "مبلغ", "تاریخ پرداخت", "وضعیت"],
  rows: [
    ["بهار 1404", "980 متر مکعب", "18,420,000 ریال", "1404/04/02", "پرداخت شده"],
    ["تابستان 1404", "1,240 متر مکعب", "24,231,122 ریال", "-------", "پرداخت نشده"],
    ["پاییز 1404", "760 متر مکعب", "14,120,000 ریال", "1404/10/15", "پرداخت شده"],
    ["زمستان 1403", "540 متر مکعب", "9,870,000 ریال", "1403/12/28", "پرداخت شده"],
  ],
};

export type WasteStatus = "registered" | "approved" | "notApplied";

/** «وضعیت» labels of the waste rows, shared by the contract and the bills tables. */
export const wasteStatusStyles: Record<WasteStatus, { label: string; tone: StatusTone }> = {
  registered: { label: "ثبت شده", tone: "accent" },
  approved: { label: "تایید شده", tone: "success" },
  notApplied: { label: "اعمال شده", tone: "neutral" },
};

export type WasteRow = {
  wasteCount: number;
  debrisCount: number;
  wasteCost: number;
  debrisCost: number;
  status: WasteStatus;
  date: string;
};

/** Rows of the «زباله و نخاله» tab: 8 rows per page and 23 pages in the design. */
const WASTE_STATUSES: WasteStatus[] = [
  "registered",
  "approved",
  "notApplied",
  "approved",
  "registered",
  "approved",
  "notApplied",
  "registered",
];

export const wasteRows: WasteRow[] = Array.from({ length: 8 * 23 }, (_, index) => ({
  wasteCount: 2304,
  debrisCount: 23412,
  wasteCost: 29122312,
  debrisCost: 29122312,
  status: WASTE_STATUSES[index % WASTE_STATUSES.length] ?? "registered",
  date: "1405/08/17",
}));

export type WastewaterAlertStatus = "registered" | "approved" | "notApplied";

/** «وضعیت» labels of the wastewater alerts, shared by the contract and the bills tables. */
export const wastewaterAlertStatusStyles: Record<
  WastewaterAlertStatus,
  { label: string; tone: StatusTone }
> = {
  registered: { label: "ثبت شده", tone: "accent" },
  approved: { label: "تایید شده", tone: "success" },
  notApplied: { label: "اعمال شده", tone: "neutral" },
};

export type WastewaterAlertRow = {
  agent: string;
  description: string;
  status: WastewaterAlertStatus;
  date: string;
};

/** Rows of the «اخطارهای فاضلاب» tab. */
const WASTEWATER_ALERT_STATUSES: WastewaterAlertStatus[] = [
  "registered",
  "approved",
  "notApplied",
  "approved",
  "registered",
  "approved",
  "notApplied",
  "registered",
];

export const wastewaterAlertRows: WastewaterAlertRow[] = Array.from({ length: 8 * 23 }, (_, index) => ({
  agent: "اصغر راضی نژاد",
  description: "استفاده از مواد پتروزا در آب",
  status: WASTEWATER_ALERT_STATUSES[index % WASTEWATER_ALERT_STATUSES.length] ?? "registered",
  date: "1405/08/17",
}));

export const wasteTable = {
  columns: ["نوع پسماند", "تعداد سرویس", "مبلغ", "تاریخ", "وضعیت"],
  rows: [
    ["نخاله ساختمانی", "3", "12,231,204 ریال", "1404/03/12", "تخلیه شده"],
    ["پسماند صنعتی", "2", "8,420,000 ریال", "1404/05/08", "در انتظار تخلیه"],
    ["نخاله ساختمانی", "4", "16,310,000 ریال", "1404/06/21", "تخلیه شده"],
    ["پسماند عادی", "1", "2,140,000 ریال", "1404/08/02", "تخلیه شده"],
  ],
};

export const wastewaterAlertTable = {
  columns: ["شماره اخطار", "نوع اخطار", "تاریخ", "مهلت رفع", "وضعیت"],
  rows: [
    ["120/340", "اخطار فاضلاب", "1404/03/12", "3 روز", "در حال بررسی"],
    ["120/341", "سرریز پساب", "1404/04/05", "5 روز", "رفع شده"],
    ["120/342", "عدم استاندارد پساب", "1404/06/18", "7 روز", "در حال بررسی"],
    ["120/343", "اخطار فاضلاب", "1404/08/09", "3 روز", "رفع شده"],
  ],
};

export const tabTables = {
  invoices: invoiceTable,
  water: waterTable,
  waste: wasteTable,
  "wastewater-alerts": wastewaterAlertTable,
} as const;

export function formatAmount(value: number) {
  return Math.abs(value).toLocaleString("en-US");
}

/**
 * «3 روز 12 ساعت» for a span of milliseconds. Minutes are never shown, and a
 * zero unit is left out («23 ساعت», «3 روز»); under an hour reads «کمتر از یک ساعت».
 */
export function formatDuration(span: number, separator = " "): string {
  const days = Math.floor(span / 86_400_000);
  const hours = Math.floor((span % 86_400_000) / 3_600_000);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} روز`);
  if (hours > 0) parts.push(`${hours} ساعت`);
  return parts.length > 0 ? parts.join(separator) : "کمتر از یک ساعت";
}

/** «3 روز 12 ساعت» for the time left until `ms` from `now`; null when it has passed. */
export function formatRemaining(
  ms: number | null | undefined,
  now = Date.now(),
  separator = " ",
): string | null {
  if (!ms || ms <= now) return null;
  return formatDuration(ms - now, separator);
}
