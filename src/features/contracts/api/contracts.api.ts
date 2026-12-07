import { formatJalali } from "@/lib/date";
import { fromEpoch, industryBlob, industryPage } from "@/lib/industry-http";
import type {
  Contract,
  ContractCompany,
  InvoiceRow,
  InvoiceStatus,
  LedgerRow,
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

type ApiLand = {
  _id: string;
  codeId?: string;
  meterage?: number;
  walletBalance?: number;
  companiesDetailed?: ApiCompany[];
  limitedAccess?: { endDate?: number; description?: string } | null;
  negativeSince?: number;
  financialData?: {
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
      agentId?: string;
    };
  };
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
};
const MAX_PAGES = 20;
const EMPTY = "——";

type TransactionOriginData = NonNullable<NonNullable<ApiTransaction["transactionOrigin"]>["data"]>;

/**
 * The «توضیحات» column: manual rows carry a free-text note, invoices are described by their short
 * id and gateway receipts by the id of the payment they were created from.
 */
function transactionDescription(data: TransactionOriginData | undefined): string {
  return data?.description?.trim() || data?.shortId || data?.sourceId || EMPTY;
}

/** `invoiceType` of the service, as the invoices' «بابت» column shows it. */
const INVOICE_TYPES: Record<number, string> = {
  1: "آب و فاضلاب",
  2: "خدمات ماهانه و پسماند",
};

/** `transactionOrigin.kind` of a wallet transaction, as the ledger's «منشأ» column shows it. */
const TRANSACTION_ORIGINS: Record<string, string> = {
  Manual: "دستی",
  Invoice: "فاکتور",
  ManualPaymentReceipt: "رسید پرداخت دستی",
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
    area: land.meterage ?? 0,
    owner: company?.companyName ?? EMPTY,
    balance: land.walletBalance ? land.walletBalance : null,
    access: { label: "ندارد", tone: land.limitedAccess ? "danger" : "success" },
    debtSince: land.negativeSince ?? null,
    limitEndsAt: land.limitedAccess?.endDate ?? null,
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

/** Every land of the town as a contract row. */
export async function fetchContracts(): Promise<Contract[]> {
  const rows: Contract[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiLand, Contract>(
      "/tb/lands/read",
      { page },
      toContract,
    );
    rows.push(...result.items);
    if (page >= result.totalPages) break;
  }

  return rows;
}

/** The land (with its id) that matches the contract code, or null. */
export async function fetchLandByCode(code: string): Promise<ApiLand | null> {
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiLand, ApiLand>(
      "/tb/lands/read",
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
export async function fetchLedgerRows(landId: string): Promise<LedgerRow[]> {
  const rows: LedgerRow[] = [];
  let index = 0;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiTransaction, ApiTransaction>(
      `/tb/lands/${landId}/wallet/transactions`,
      { page },
      (item) => item,
    );
    for (const item of result.items) {
      index += 1;
      rows.push({
        id: index,
        origin: TRANSACTION_ORIGINS[item.transactionOrigin?.kind ?? ""] ?? item.transactionOrigin?.kind ?? EMPTY,
        description: transactionDescription(item.transactionOrigin?.data),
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

/** The wastewater warns raised for one land. */
export async function fetchWastewaterAlertRows(landId: string): Promise<WastewaterAlertRow[]> {
  const rows: WastewaterAlertRow[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiWarn, ApiWarn>(
      `/tb/lands/${landId}/warns/read`,
      { page },
      (item) => item,
    );
    for (const item of result.items) {
      rows.push({
        agent: item.agentName ?? EMPTY,
        description: item.description ?? EMPTY,
        status: ALERT_STATES[item.state ?? 1] ?? "registered",
        date: dateOf(item.createdDate),
      });
    }
    if (page >= result.totalPages) break;
    if (result.items.length === 0) break;
  }

  return rows;
}

/** The waste services recorded for one land. */
export async function fetchWasteRows(landId: string): Promise<WasteRow[]> {
  const rows: WasteRow[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiWaste, ApiWaste>(
      `/tb/lands/${landId}/garbageWaste/read`,
      { page },
      (item) => item,
    );
    for (const item of result.items) {
      rows.push({
        wasteCount: item.garbageCount ?? 0,
        debrisCount: item.wasteCount ?? 0,
        wasteCost: item.garbageCost ?? 0,
        debrisCost: item.wasteCost ?? 0,
        status: WASTE_STATES[item.state ?? 1] ?? "registered",
        date: dateOf(item.createdDate),
      });
    }
    if (page >= result.totalPages) break;
    if (result.items.length === 0) break;
  }

  return rows;
}

/** The water meter readings recorded for one land. */
export async function fetchWaterRows(landId: string): Promise<WaterRow[]> {
  const rows: WaterRow[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiWater, ApiWater>(
      `/tb/lands/${landId}/waterSewage/read`,
      { page },
      (item) => item,
    );
    for (const item of result.items) {
      rows.push({
        previous: item.meter?.previousMeterNumber ?? 0,
        current: item.meter?.currentMeterNumber ?? 0,
        consumption: item.calculation?.waterUsage ?? 0,
        excess: item.calculation?.excessWaterUsage ?? 0,
        agent: item.workflow?.find((step) => step.data?.userName)?.data?.userName ?? EMPTY,
        status: "registered",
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
      });
    }
    if (page >= result.totalPages) break;
    if (result.items.length === 0) break;
  }

  return rows;
}

/** Creation date of every wallet transaction, keyed by id (some invoice payments have no date of their own). */
async function fetchTransactionDates(landId: string): Promise<Map<string, number>> {
  const dates = new Map<string, number>();

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiTransaction, ApiTransaction>(
      `/tb/lands/${landId}/wallet/transactions`,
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

/** The invoices issued for one land. */
export async function fetchInvoices(landId: string): Promise<InvoiceRow[]> {
  const rows: InvoiceRow[] = [];
  const transactionDates = await fetchTransactionDates(landId);

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiInvoice, ApiInvoice>(
      `/tb/lands/${landId}/invoices/read`,
      { page },
      (item) => item,
    );
    for (const item of result.items) {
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
      const lastPayment = paymentList[paymentList.length - 1];
      const settledAt = item.paidDate
        ? dateOf(item.paidDate)
        : lastPayment
          ? lastPayment.date
          : "------";
      rows.push({
        subject: INVOICE_TYPES[item.invoiceType ?? 0] ?? item.shortId ?? "فاکتور",
        amount,
        paid,
        status: invoiceStatus(paid, amount),
        settledAt,
        period: item.periodNumber ?? item.invoiceType ?? 0,
        createdAt: item.createdDate ? dateOf(item.createdDate) : "------",
        payments: paymentList.length,
        paymentList,
        invoiceId: item._id,
        landId,
      });
    }
    if (page >= result.totalPages) break;
    if (result.items.length === 0) break;
  }

  return rows;
}

/** The invoice document rendered by the town service. */
export async function fetchInvoicePrint(landId: string, invoiceId: string): Promise<Blob> {
  return industryBlob(`/tb/lands/${landId}/invoices/${invoiceId}/print`);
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
