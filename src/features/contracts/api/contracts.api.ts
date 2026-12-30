import { formatJalali } from "@/lib/date";
import type { DownloadedFile } from "@/lib/download";
import { fromEpoch, industryBlob, industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import { waterStatusByState } from "../data";
import type {
  Contract,
  ContractCompany,
  InvoiceAdjustment,
  InvoiceRow,
  InvoiceStatus,
  LedgerRow,
  PayReceiptRow,
  PayReceiptStatus,
  WasteRow,
  WasteStatus,
  WaterRow,
  WastewaterAlertRow,
  WastewaterAlertStatus,
} from "../data";

type ApiCompany = {
  companyName?: string;
  ceoName?: string;
  industrialUse?: number;
  identityCodes?: { type?: string; data?: { nationalId?: string } };
  employeesCount?: number;
  isOwner?: boolean;
  branchId?: string;
  branchSize?: number;
  branchDisplaySize?: string;
  personCount?: number;
};

export type ApiLand = {
  _id: string;
  codeId?: string;
  meterage?: number;
  walletBalance?: number;
  companiesDetailed?: ApiCompany[];
  limitedAccess?: { endDate?: number; description?: string } | null;
  negativeSince?: number;
  financialData?: {
    subCodeId?: string;
    waterBranches?: { _id?: string; displaySize?: string; permittedWaterUsage?: number }[];
  };
};

type ApiTransaction = {
  _id: string;
  transactionType?: number;
  transactionOrigin?: {
    kind?: string;
    /** `description` on manual rows, `shortId` on invoices and `sourceId` on gateway receipts. */
    data?: {
      description?: string;
      shortId?: string;
      invoiceId?: string;
      sourceId?: string;
      refId?: string;
      reason?: string;
      agentId?: string;
      userName?: string;
      agentName?: string;
      creatorName?: string;
      note?: string;
      comment?: string;
    };
  };
  description?: string;
  reason?: string;
  allocatedAmount?: number;
  amount?: number;
  balanceAfter?: number;
  createdDate?: number;
};

type ApiWarn = {
  _id: string;
  agentName?: string;
  description?: string;
  state?: number;
  createdDate?: number;
};

type ApiWaste = {
  _id: string;
  garbageCount?: number;
  wasteCount?: number;
  garbageCost?: number;
  wasteCost?: number;
  state?: number;
  createdDate?: number;
};

type ApiWater = {
  _id: string;
  landMeta?: {
    branchId?: string;
    branchSize?: number;
    branchDisplaySize?: string;
    personCount?: number;
  };
  meter?: {
    currentMeterNumber?: number;
    previousMeterNumber?: number;
    isBroken?: boolean;
    isReset?: boolean;
    isFirst?: boolean;
  };
  calculation?: {
    waterUsage?: number;
    excessWaterUsage?: number;
    ourSub?: number;
    netOurSub?: number;
    waterUsageCost?: number;
    excessWaterUsageCost?: number;
    humanWaste?: number;
    industrialWaste?: number;
    humanWasteCost?: number;
    industrialWasteCost?: number;
    pollutionFines?: number;
    sewageFinalCost?: number;
  };
  branchDisplaySize?: string;
  meterImage?: string;
  state?: number;
  workflow?: { kind?: string; data?: { userName?: string } }[];
  createdDate?: number;
};

type ApiAdjustment = {
  amount?: number;
  adjustAmount?: number;
  description?: string;
  reason?: string;
  note?: string;
  comment?: string;
  createdDate?: number;
  date?: number;
  userName?: string;
  agentName?: string;
  creatorName?: string;
};

type ApiInvoice = {
  _id: string;
  shortId?: string;
  invoiceType?: number;
  invoiceData?: {
    previousMeter?: number;
    currentMeter?: number;
    waterUsage?: number;
    waterUsageCost?: number;
    sewageCost?: number;
    ourSubFee?: number;
    vatTax?: number;
    meterReadingDate?: number;
    monthlyServiceCost?: number;
    garbageWasteCost?: number;
  };
  landData?: {
    customerName?: string;
    customerNationalId?: string;
    subCodeId?: string;
    codeId?: string;
  };
  townIdentityCodes?: { regNumber?: string; nationalId?: string; economicCode?: string };
  status?: number;
  totalAmount?: number;
  paidAmount?: number;
  paidDate?: number;
  fromDate?: number;
  toDate?: number;
  periodNumber?: number;
  payDeadline?: number;
  invoiceDate?: number;
  createdDate?: number;
  payments?: { transactionId?: string; amount?: number; date?: number }[];
  adjustments?: ApiAdjustment[];
  invoiceAdjustments?: ApiAdjustment[];
  adjustment?: ApiAdjustment | ApiAdjustment[];
};
type ApiPayReceipt = {
  _id?: string;
  landId?: string;
  landCodeId?: string;
  senderName?: string;
  bank?: number;
  trackingNum?: string;
  imageId?: string;
  currentState?: number;
  createdDate?: number;
  amount?: number;
  approvedAmount?: number;
  approvedDate?: number;
  stateDate?: number;
  reviewedDate?: number;
};

const MAX_PAGES = 20;
const EMPTY = "——";

const PAY_RECEIPT_STATES: Record<number, PayReceiptStatus> = {
  1: "pending",
  2: "approved",
  3: "rejected",
};

const BANK_NAMES: Record<number, string> = {
  0x01: "قرض‌الحسنه مهر ایران",
  0x02: "قرض‌الحسنه رسالت",
  0x03: "مؤسسه ملل",
  0x04: "اقتصاد نوین",
  0x05: "پارسیان",
  0x06: "پاسارگاد",
  0x07: "کارآفرین",
  0x08: "سامان",
  0x09: "سینا",
  0x0a: "سرمایه",
  0x0b: "شهر",
  0x0c: "دی",
  0x0d: "صادرات ایران",
  0x0e: "ملت",
  0x0f: "تجارت",
  0x10: "رفاه",
  0x11: "گردشگری",
  0x12: "ایران زمین",
  0x13: "خاورمیانه",
  0x14: "ملی ایران",
  0x15: "سپه",
  0x16: "توسعه صادرات",
  0x17: "صنعت و معدن",
  0x18: "کشاورزی",
  0x19: "مسکن",
  0x1a: "پست بانک",
  0x1b: "توسعه تعاون",
};

/**
 * Formats the «منشأ» and «توضیحات» of a wallet transaction from its `transactionOrigin`.
 */
function getFormattedTransactionOriginData(transactionItem: ApiTransaction): {
  originName: string;
  originDecsription: string;
} {
  const kind = transactionItem.transactionOrigin?.kind;
  const data = transactionItem.transactionOrigin?.data;
  switch (kind) {
    case "Invoice":
      return { originName: "صدور فاکتور", originDecsription: `شماره فاکتور ${data?.shortId ?? ""}`.trim() };
    case "InvoiceAdjustment":
      return { originName: "اصلاح فاکتور", originDecsription: `شماره فاکتور ${data?.shortId ?? ""}`.trim() };
    case "Manual":
      return { originName: "مدیر مالی", originDecsription: data?.description ?? "" };
    case "ManualPaymentReceipt":
      return { originName: "رسید پرداختی", originDecsription: "----" };
    case "PaymentGateway":
      return { originName: "درگاه پرداخت", originDecsription: `شماره رهگیری ${data?.refId ?? data?.sourceId ?? ""}`.trim() };
    case "System":
      return { originName: "سیستم", originDecsription: data?.reason ?? data?.description ?? "" };
    default:
      return { originName: "نامشخص", originDecsription: "" };
  }
}

/** `invoiceType` of the service, as the invoices' «بابت» column shows it. */
const INVOICE_TYPES: Record<number, string> = {
  1: "آب و فاضلاب",
  2: "شارژ و نگهداری",
};

const ALERT_STATES: Record<number, WastewaterAlertStatus> = {
  1: "registered",
  2: "approved",
  3: "notApplied",
};

const WASTE_STATES: Record<number, WasteStatus> = {
  1: "registered",
  2: "approved",
  3: "notApplied",
};

function toContract(land: ApiLand): Contract {
  const company = land.companiesDetailed?.[0];

  return {
    code: land.codeId ?? EMPTY,
    accountingCode: land.financialData?.subCodeId || undefined,
    area: land.meterage ?? 0,
    owner: company?.companyName ?? EMPTY,
    balance: land.walletBalance ? land.walletBalance : null,
    access: { label: "ندارد", tone: land.limitedAccess ? "danger" : "success" },
    debtSince: land.negativeSince ?? null,
    limitEndsAt: land.limitedAccess?.endDate ?? null,
    limitReason: land.limitedAccess?.description || undefined,
    shares: land.financialData?.waterBranches?.length ?? 0,
  };
}

const dateOf = (value: number | undefined) => formatJalali(fromEpoch(value));
const clockOf = (value: number | undefined) => {
  const iso = fromEpoch(value);
  if (!iso) return "--:--";
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

function invoiceStatus(paid: number, amount: number): InvoiceStatus {
  if (amount <= 0) return "settled";
  if (paid >= amount) return "settled";
  if (paid > 0) return "settling";
  return "unpaid";
}

/** Sort orders of `GET /financial/lands/read`. */
export const LAND_SORTS = {
  balanceDesc: 1,
  balanceAsc: 2,
  debtDateDesc: 3,
  debtDateAsc: 4,
  codeDesc: 5,
  codeAsc: 6,
  areaDesc: 7,
  areaAsc: 8,
} as const;

export type LandSort = (typeof LAND_SORTS)[keyof typeof LAND_SORTS];

/** One page of the town's lands as contract rows; the search and filters run on the server. */
export async function fetchContracts(
  page = 1,
  searchKeyword = "",
  financial = false,
  options: { isDebtor?: boolean; sort?: LandSort } = {},
): Promise<Paginated<Contract>> {
  return industryPage<ApiLand, Contract>(
    financial ? "/financial/lands/read" : "/tb/lands/read",
    {
      page,
      searchKeyword: searchKeyword.trim() || undefined,
      isDebtor: financial ? options.isDebtor : undefined,
      sort: financial ? options.sort : undefined,
    },
    toContract,
  );
}

/** Excel export of the lands that match the current filters. */
export async function exportLands(
  options: { searchKeyword?: string; isDebtor?: boolean; sort?: LandSort } = {},
  financial = true,
): Promise<DownloadedFile> {
  return industryHttp<DownloadedFile>(
    financial ? "/financial/lands/export" : "/tb/lands/export",
    {
      params: {
        searchKeyword: options.searchKeyword?.trim() || undefined,
        isDebtor:
          options.isDebtor === undefined ? undefined : String(options.isDebtor),
        sort: options.sort,
      },
      responseType: "blob",
      includeContentDisposition: true,
    },
  );
}

/** Creates a manual wallet transaction for one land (1 = deposit, 2 = withdrawal). */
export async function createLandWalletTransaction(
  landId: string,
  input: { transactionType: 1 | 2; amount: number; description: string },
): Promise<void> {
  await industryHttp<unknown>(`/financial/lands/${landId}/wallet/createTransaction`, {
    method: "POST",
    body: input,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

/** Changes the accounting code (`subCodeId`) of one land. */
export async function updateLandSubCode(landId: string, newSubCode: string): Promise<void> {
  await industryHttp<unknown>(`/financial/lands/${landId}/info/editSubCodeId`, {
    method: "POST",
    body: { newSubCode },
  });
}

/** Adds a water branch to one land. */
export async function addLandWaterBranch(
  landId: string,
  input: { branchSize: string; maxPermittedWater: number },
): Promise<void> {
  await industryHttp<unknown>(`/financial/lands/${landId}/info/waterBranch/add`, {
    method: "POST",
    body: input,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

/** Removes a water branch from one land. */
export async function removeLandWaterBranch(landId: string, branchId: string): Promise<void> {
  await industryHttp<unknown>(`/financial/lands/${landId}/info/waterBranch/${branchId}/remove`, {
    method: "POST",
  });
}

/** Puts a land under an access limit until `endDate` (or forever with -1). */
export async function addLandLimitedAccess(
  landId: string,
  input: { endDate: number; description: string },
): Promise<void> {
  await industryHttp<unknown>(`/financial/lands/${landId}/limitedAccess/add`, {
    method: "POST",
    body: input,
  });
}

/** Removes the access limit of one land. */
export async function removeLandLimitedAccess(landId: string): Promise<void> {
  await industryHttp<unknown>(`/financial/lands/${landId}/limitedAccess/remove`, {
    method: "POST",
  });
}

/** The land (with its id) that matches the contract code, or null. */
export async function fetchLandByCode(code: string, financial = false): Promise<ApiLand | null> {
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiLand, ApiLand>(
      financial ? "/financial/lands/read" : "/tb/lands/read",
      { page },
      (item) => item,
    );
    const found = result.items.find((land) => land.codeId === code);
    if (found) return found;
    if (page >= result.totalPages) break;
  }
  return null;
}

/** The wallet transactions of one land as ledger rows. */
export async function fetchLedgerRows(landId: string, financial = false): Promise<LedgerRow[]> {
  const rows: LedgerRow[] = [];
  let index = 0;
  const path = financial
    ? `/financial/lands/${landId}/wallet/transactions`
    : `/tb/lands/${landId}/wallet/transactions`;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiTransaction, ApiTransaction>(
      path,
      { page },
      (item) => item,
    );
    for (const item of result.items) {
      index += 1;
      const formatted = getFormattedTransactionOriginData(item);
      rows.push({
        id: index,
        origin: formatted.originName,
        description: formatted.originDecsription,
        allocated: item.allocatedAmount ? item.allocatedAmount : null,
        date: dateOf(item.createdDate),
        balance: item.balanceAfter ?? 0,
        amount: item.amount ?? 0,
        direction: item.transactionType === 1 ? "in" : "out",
      });
    }
    if (page >= result.totalPages) break;
    if (result.items.length === 0) break;
  }

  return rows;
}

/** One page of the wastewater warns raised for one land. */
export async function fetchWastewaterAlertRows(
  landId: string,
  page = 1,
): Promise<Paginated<WastewaterAlertRow>> {
  return industryPage<ApiWarn, WastewaterAlertRow>(
    `/tb/lands/${landId}/warns/read`,
    { page },
    (item) => ({
      agent: item.agentName ?? EMPTY,
      description: item.description ?? EMPTY,
      status: ALERT_STATES[item.state ?? 1] ?? "registered",
      date: dateOf(item.createdDate),
    }),
  );
}

/** One page of the waste services recorded for one land. */
export async function fetchWasteRows(
  landId: string,
  page = 1,
  financial = false,
  options: { state?: number; sort?: number } = {},
): Promise<Paginated<WasteRow>> {
  return industryPage<ApiWaste, WasteRow>(
    financial ? "/financial/garbageWaste/read" : `/tb/lands/${landId}/garbageWaste/read`,
    financial ? { page, landId, ...options } : { page },
    (item) => ({
      wasteCount: item.garbageCount ?? 0,
      debrisCount: item.wasteCount ?? 0,
      wasteCost: item.garbageCost ?? 0,
      debrisCost: item.wasteCost ?? 0,
      status: WASTE_STATES[item.state ?? 1] ?? "registered",
      date: dateOf(item.createdDate),
    }),
  );
}

/** One page of the water meter readings recorded for one land. */
export async function fetchWaterRows(
  landId: string,
  page = 1,
  financial = false,
  options: {
    state?: number;
    hasExcessWaterUsage?: boolean;
    meterIsBroken?: boolean;
    meterIsReset?: boolean;
    sort?: number;
  } = {},
): Promise<Paginated<WaterRow>> {
  return industryPage<ApiWater, WaterRow>(
    financial ? "/financial/waterSewage/read" : `/tb/lands/${landId}/waterSewage/read`,
    financial ? { page, landId, ...options } : { page },
    (item) => ({
      previous: item.meter?.previousMeterNumber ?? 0,
      current: item.meter?.currentMeterNumber ?? 0,
      consumption: item.calculation?.waterUsage ?? 0,
      excess: item.calculation?.excessWaterUsage ?? 0,
      agent: (() => {
        const creator = item.workflow?.find(
          (step) =>
            step.kind === "CreatedByAgent" ||
            step.kind === "CreateByAgent" ||
            step.kind === "CreatedByCompany" ||
            step.kind === "CreateByCompany" ||
            /agent/i.test(step.kind ?? "") ||
            /company/i.test(step.kind ?? ""),
        );
        if (/company/i.test(creator?.kind ?? "")) return "شرکت";
        if (/agent/i.test(creator?.kind ?? "")) return "مامور";
        return EMPTY;
      })(),
      status: waterStatusByState[item.state ?? 1] ?? "registered",
      alerts: 0,
      date: dateOf(item.createdDate),
      time: clockOf(item.createdDate),
      isBroken: item.meter?.isBroken ?? false,
      isReset: item.meter?.isReset ?? false,
      isFirst: item.meter?.isFirst ?? false,
      subscription: item.calculation?.ourSub ?? 0,
      netSubscription: item.calculation?.netOurSub ?? 0,
      waterCost: item.calculation?.waterUsageCost ?? 0,
      excessCost: item.calculation?.excessWaterUsageCost ?? 0,
      humanWaste: item.calculation?.humanWaste ?? 0,
      industrialWaste: item.calculation?.industrialWaste ?? 0,
      humanWasteCost: item.calculation?.humanWasteCost ?? 0,
      industrialWasteCost: item.calculation?.industrialWasteCost ?? 0,
      pollutionFines: item.calculation?.pollutionFines ?? 0,
      sewageCost: item.calculation?.sewageFinalCost ?? 0,
      state: item.state,
      imageId: item.meterImage,
      branchSize: item.landMeta?.branchSize,
      branchDisplaySize: item.landMeta?.branchDisplaySize ?? item.branchDisplaySize,
      personCount: item.landMeta?.personCount,
    }),
  );
}

/** Creation date of every wallet transaction, keyed by id (some invoice payments have no date of their own). */
async function fetchTransactionDates(landId: string, financial = false): Promise<Map<string, number>> {
  const dates = new Map<string, number>();
  const path = financial
    ? `/financial/lands/${landId}/wallet/transactions`
    : `/tb/lands/${landId}/wallet/transactions`;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiTransaction, ApiTransaction>(
      path,
      { page },
      (item) => item,
    );
    for (const item of result.items) {
      if (item.createdDate) dates.set(item._id, item.createdDate);
    }
    if (page >= result.totalPages) break;
    if (result.items.length === 0) break;
  }

  return dates;
}

/** Wallet payment receipts, filtered to one land when its id is given. */
export async function fetchPayReceipts(landId?: string): Promise<PayReceiptRow[]> {
  const body = await industryHttp<{ data?: ApiPayReceipt[] } | ApiPayReceipt[]>(
    "/financial/payReceipts/read",
    { envelope: true },
  );
  const list = Array.isArray(body) ? body : (body?.data ?? []);
  return list
    .filter((item) => !landId || item.landId === landId)
    .map((item, index) => ({
      id: item._id ?? String(index),
      landId: item.landId ?? "",
      landCode: item.landCodeId ?? EMPTY,
      senderName: item.senderName ?? EMPTY,
      bank: item.bank != null ? (BANK_NAMES[item.bank] ?? "نامشخص") : EMPTY,
      trackingNum: item.trackingNum ?? EMPTY,
      status: PAY_RECEIPT_STATES[item.currentState ?? 1] ?? "pending",
      amount: item.approvedAmount ?? item.amount ?? null,
      sentAt: dateOf(item.createdDate),
      approvedAt: dateOf(item.approvedDate ?? item.reviewedDate ?? item.stateDate),
      imageId: item.imageId,
    }));
}

/** Signed image url of one payment receipt. */
export async function fetchPayReceiptImageUrl(landId: string, itemId: string) {
  const body = await industryHttp<{ data?: string }>(
    `/financial/payReceipts/${landId}/${itemId}/getImageUrl`,
    { envelope: true },
  );
  return body?.data ?? null;
}

/** Accepts or rejects a pending payment receipt. */
export async function operatePayReceipt(
  landId: string,
  itemId: string,
  payload:
    | { type: "Accept"; data: { amount: number } }
    | { type: "Reject"; data: { description: string } },
) {
  return industryHttp(`/financial/payReceipts/${landId}/${itemId}/newOperation`, {
    method: "POST",
    body: payload,
  });
}

/** One page of the invoices issued for one land. */
export async function fetchInvoices(
  landId: string,
  page = 1,
  financial = false,
  options: { status?: 1 | 2 | 3; sort?: number } = {},
): Promise<Paginated<InvoiceRow>> {
  const transactionDates = await fetchTransactionDates(landId, financial);

  return industryPage<ApiInvoice, InvoiceRow>(
    financial ? "/financial/invoices/read" : `/tb/lands/${landId}/invoices/read`,
    financial ? { page, landId, ...options } : { page },
    (item) => {
      const amount =
        item.totalAmount ??
        (item.invoiceData?.waterUsageCost ?? 0) +
          (item.invoiceData?.sewageCost ?? 0) +
          (item.invoiceData?.ourSubFee ?? 0) +
          (item.invoiceData?.vatTax ?? 0) +
          (item.invoiceData?.monthlyServiceCost ?? 0) +
          (item.invoiceData?.garbageWasteCost ?? 0);
      const paid = item.paidAmount ?? 0;
      const paymentList = (item.payments ?? [])
        .map((payment) => {
          // The payment date is often 0; the matching wallet transaction still knows when it was created.
          const stamp =
            payment.date ||
            (payment.transactionId ? transactionDates.get(payment.transactionId) : undefined) ||
            0;
          return {
            amount: payment.amount ?? 0,
            date: stamp ? dateOf(stamp) : "------",
            time: stamp,
          };
        })
        .sort((a, b) => a.time - b.time)
        .map(({ amount: paymentAmount, date }) => ({ amount: paymentAmount, date }));
      const rawAdjustments = item.adjustments ?? item.invoiceAdjustments ?? item.adjustment ?? [];
      const adjustments = (Array.isArray(rawAdjustments) ? rawAdjustments : [rawAdjustments]).map(
        (adjustment) => ({
          description:
            adjustment.description ?? adjustment.reason ?? adjustment.note ?? adjustment.comment ?? EMPTY,
          date: dateOf(adjustment.createdDate ?? adjustment.date),
          amount: adjustment.amount ?? adjustment.adjustAmount ?? 0,
          by: adjustment.userName ?? adjustment.agentName ?? adjustment.creatorName ?? "مدیر مالی",
        }),
      );
      const lastPayment = paymentList[paymentList.length - 1];
      const settledAt = item.paidDate
        ? dateOf(item.paidDate)
        : lastPayment
          ? lastPayment.date
          : "------";
      return {
        subject: INVOICE_TYPES[item.invoiceType ?? 0] ?? item.shortId ?? "فاکتور",
        amount,
        paid,
        status: invoiceStatus(paid, amount),
        settledAt,
        period: item.periodNumber ?? item.invoiceType ?? 0,
        createdAt: item.createdDate ? dateOf(item.createdDate) : "------",
        payments: paymentList.length,
        paymentList,
        adjustments,
        invoiceId: item._id,
        shortId: item.shortId,
        landId,
      };
    },
  );
}

/** Adjustments of one invoice, read from the land wallet transactions of kind InvoiceAdjustment. */
export async function fetchInvoiceAdjustments(
  landId: string,
  invoiceId: string,
  shortId?: string,
  financial = false,
): Promise<InvoiceAdjustment[]> {
  const rows: InvoiceAdjustment[] = [];
  const path = financial
    ? `/financial/lands/${landId}/wallet/transactions`
    : `/tb/lands/${landId}/wallet/transactions`;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiTransaction, ApiTransaction>(path, { page }, (item) => item);
    for (const item of result.items) {
      if (item.transactionOrigin?.kind !== "InvoiceAdjustment") continue;
      const data = item.transactionOrigin.data;
      if (data?.invoiceId !== invoiceId && (!shortId || data?.shortId !== shortId)) continue;
      rows.push({
        description:
          data?.description ||
          data?.reason ||
          data?.note ||
          data?.comment ||
          item.description ||
          item.reason ||
          "اصلاح فاکتور",
        date: dateOf(item.createdDate),
        amount: Math.abs(item.amount ?? 0),
        by: data?.userName ?? data?.agentName ?? data?.creatorName ?? "مدیر مالی",
      });
    }
    if (page >= result.totalPages) break;
    if (result.items.length === 0) break;
  }

  return rows;
}

/** Applies an adjustment (1 = increase, 2 = decrease) to one invoice. */
export async function adjustInvoice(
  invoiceId: string,
  input: { adjustType: 1 | 2; amount: number; description: string },
): Promise<void> {
  await industryHttp<unknown>(`/financial/invoices/${invoiceId}/adjustment`, {
    method: "POST",
    body: input,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

/** The invoice document rendered by the town service. */
export async function fetchInvoicePrint(
  landId: string,
  invoiceId: string,
  financial = false,
): Promise<Blob> {
  return industryBlob(
    financial
      ? `/financial/invoices/${invoiceId}/print`
      : `/tb/lands/${landId}/invoices/${invoiceId}/print`,
  );
}

/** The companies party to a land, read from the land's own companiesDetailed list. */
export function companyRowsOf(land: ApiLand | null): ContractCompany[] {
  return (land?.companiesDetailed ?? []).map((company) => ({
    name: company.companyName ?? EMPTY,
    manager: company.ceoName || EMPTY,
    personnel: String(company.employeesCount ?? 0),
    // The service sends `Legal`/`Real` for the identity type.
    type:
      company.identityCodes?.type?.toLowerCase() === "legal"
        ? "حقوقی"
        : company.identityCodes?.type?.toLowerCase() === "real"
          ? "حقیقی"
          : company.identityCodes?.type || EMPTY,
    usage:
      company.industrialUse === 1
        ? "کارخانه"
        : company.industrialUse === 2
          ? "انبار و لجستیک"
          : company.industrialUse === 3
            ? "کارگاهی"
            : company.industrialUse === 4
              ? "خدماتی"
              : company.industrialUse !== undefined
                ? String(company.industrialUse)
                : EMPTY,
    nationalId: company.identityCodes?.data?.nationalId ?? EMPTY,
    status: company.isOwner
      ? { label: "مالک", tone: "success" }
      : { label: "مستأجر", tone: "info" },
  }));
}
