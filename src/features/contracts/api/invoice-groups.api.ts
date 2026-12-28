import { formatJalali } from "@/lib/date";
import type { DownloadedFile } from "@/lib/download";
import { fromEpoch, industryHttp } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import type { InvoiceAdjustment, InvoiceStatus } from "../data";

const EMPTY = "——";

export type InvoiceGroupRow = {
  id: string;
  title: string;
  periodNumber: number;
  invoiceDate: string;
  paymentDeadline: string;
  fromDate: string;
  toDate: string;
  totalAmount: number;
  count: number;
  status: number;
};

const dateOf = (value: unknown) => {
  if (typeof value === "string") {
    const text = value.trim();
    if (text === "" || text === "0") return EMPTY;
    if (text.includes("/")) return text;
    const parsed = Number(text);
    if (Number.isFinite(parsed)) {
      return parsed > 0 ? formatJalali(fromEpoch(parsed)) : EMPTY;
    }
    const timestamp = Date.parse(text);
    return Number.isFinite(timestamp) ? formatJalali(fromEpoch(timestamp)) : EMPTY;
  }
  const stamp = Number(value ?? 0);
  return stamp > 0 ? formatJalali(fromEpoch(stamp)) : EMPTY;
};

const num = (value: unknown) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

type LooseRecord = Record<string, unknown>;

const asRecord = (value: unknown): LooseRecord =>
  typeof value === "object" && value !== null ? (value as LooseRecord) : {};

function toGroup(item: unknown, index: number): InvoiceGroupRow {
  const raw = asRecord(item);
  const rawInvoices = [raw.invoices, raw.items, raw.invoiceList].find(Array.isArray) as unknown[] | undefined;
  const firstInvoice = asRecord(rawInvoices?.[0]);
  const periodNumber = num(raw.periodNumber ?? raw.period ?? firstInvoice.periodNumber);
  return {
    id: String(raw._id ?? raw.id ?? raw.groupId ?? index),
    title: String(raw.title ?? raw.name ?? raw.description ?? (periodNumber ? `دوره ${periodNumber}` : EMPTY)),
    periodNumber,
    invoiceDate: dateOf(
      raw.invoiceDate ?? raw.createdDate ?? raw.fromDate ?? firstInvoice.invoiceDate ?? firstInvoice.createdDate,
    ),
    paymentDeadline: dateOf(
      raw.paymentDeadline ?? raw.payDeadline ?? raw.deadline ?? raw.dueDate ?? firstInvoice.payDeadline,
    ),
    fromDate: dateOf(
      raw.previousInvoiceDate ??
        raw.fromDate ??
        raw.startDate ??
        raw.from ??
        raw.periodFrom ??
        raw.periodStart ??
        raw.invoiceFromDate ??
        raw.fromInvoiceDate ??
        raw.invoicesFrom ??
        firstInvoice.fromDate,
    ),
    toDate: dateOf(
      raw.toDate ??
        raw.endDate ??
        raw.to ??
        raw.periodTo ??
        raw.periodEnd ??
        raw.invoiceToDate ??
        raw.toInvoiceDate ??
        raw.invoicesTo ??
        firstInvoice.toDate ??
        raw.invoiceDate,
    ),
    totalAmount: num(raw.totalAmount ?? raw.totalCost ?? raw.sumAmount ?? raw.amount),
    count: num(
      raw.count ??
        raw.invoiceCount ??
        raw.invoicesCount ??
        raw.totalInvoices ??
        raw.numberOfInvoices ??
        raw.totalCount ??
        raw.totalItems ??
        raw.total ??
        (Array.isArray(raw.invoices) ? raw.invoices.length : raw.invoices) ??
        rawInvoices?.length,
    ),
    status: num(raw.status ?? firstInvoice.status),
  };
}

/** `/financial/invoices/groups?invoiceType=1|2&page=`: invoice groups of one invoice type. */
export async function fetchInvoiceGroups(
  invoiceType: 1 | 2,
  page = 1,
): Promise<Paginated<InvoiceGroupRow>> {
  const body = await industryHttp<{ data?: unknown[]; meta?: Record<string, number> }>(
    "/financial/invoices/groups",
    { params: { invoiceType, page }, envelope: true },
  );
  const list = Array.isArray(body?.data) ? body.data : [];
  const meta = body?.meta ?? {};
  return {
    items: list.map(toGroup),
    page: num(meta.current_page) || page,
    pageSize: num(meta.per_page) || list.length,
    total: num(meta.total_items) || list.length,
    totalPages: Math.max(1, num(meta.total_pages) || 1),
  };
}

export type InvoiceSort = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type GroupInvoiceRow = {
  id: string;
  invoiceId: string;
  shortId: string;
  landId: string;
  subject: string;
  company: string;
  code: string;
  amount: number;
  paid: number;
  status: InvoiceStatus;
  settledAt: string;
  period: number;
  invoiceDate: string;
  deadline: string;
  hasAdjustment: boolean;
  paymentList: { amount: number; date: string }[];
  adjustments: InvoiceAdjustment[];
};

function invoiceStatus(paid: number, amount: number): InvoiceStatus {
  if (amount <= 0) return "settled";
  if (paid >= amount) return "settled";
  if (paid > 0) return "settling";
  return "unpaid";
}

const INVOICE_TYPES: Record<number, string> = {
  1: "آب و فاضلاب",
  2: "شارژ و نگهداری",
};

function toGroupInvoice(item: unknown, index: number): GroupInvoiceRow {
  const raw = asRecord(item);
  const landData = asRecord(raw.landData);
  const invoiceData = asRecord(raw.invoiceData);
  const invoiceType = num(raw.invoiceType);
  const amount =
    num(raw.totalAmount) ||
    num(invoiceData.waterUsageCost) +
      num(invoiceData.sewageCost) +
      num(invoiceData.ourSubFee) +
      num(invoiceData.vatTax) +
      num(invoiceData.monthlyServiceCost) +
      num(invoiceData.garbageWasteCost);
  const paid = num(raw.paidAmount);
  const rawPayments = Array.isArray(raw.payments) ? raw.payments : [];
  const paymentList = rawPayments
    .map((entry) => {
      const payment = asRecord(entry);
      return {
        amount: num(payment.amount),
        date: dateOf(payment.date),
      };
    })
    .filter((payment) => payment.date !== EMPTY || payment.amount > 0);
  const rawAdjustments = raw.adjustments ?? raw.invoiceAdjustments ?? raw.adjustment ?? [];
  const adjustmentList = Array.isArray(rawAdjustments) ? rawAdjustments : [rawAdjustments];
  const adjustments: InvoiceAdjustment[] = adjustmentList.map((entry) => {
    const adjustment = asRecord(entry);
    return {
      description:
        String(adjustment.description ?? adjustment.reason ?? adjustment.note ?? adjustment.comment ?? EMPTY),
      date: dateOf(adjustment.createdDate ?? adjustment.date),
      amount: num(adjustment.amount ?? adjustment.adjustAmount),
      by: String(adjustment.userName ?? adjustment.agentName ?? adjustment.creatorName ?? "مدیر مالی"),
    };
  });
  const lastPayment = paymentList[paymentList.length - 1];
  const settledAt = raw.paidDate
    ? dateOf(raw.paidDate)
    : lastPayment
      ? lastPayment.date
      : EMPTY;

  return {
    id: String(raw._id ?? raw.id ?? index),
    invoiceId: String(raw._id ?? raw.id ?? ""),
    shortId: String(raw.shortId ?? raw.invoiceNumber ?? raw.number ?? EMPTY),
    landId: String(landData.landId ?? raw.landId ?? ""),
    subject: INVOICE_TYPES[invoiceType] ?? String(raw.shortId ?? "فاکتور"),
    company: String(landData.customerName ?? raw.customerName ?? raw.companyName ?? EMPTY),
    code: String(landData.subCodeId ?? landData.codeId ?? raw.landCodeId ?? raw.codeId ?? EMPTY),
    amount,
    paid,
    status: invoiceStatus(paid, amount),
    settledAt,
    period: num(raw.periodNumber ?? raw.period),
    invoiceDate: dateOf(raw.invoiceDate ?? raw.createdDate),
    deadline: dateOf(raw.payDeadline ?? raw.paymentDeadline ?? raw.deadline),
    hasAdjustment:
      Boolean(raw.hasAdjustment) || adjustments.filter((entry) => entry.description !== EMPTY).length > 0,
    paymentList,
    adjustments,
  };
}

type GroupInvoicesOptions = {
  page?: number;
  searchKeyword?: string;
  sort?: InvoiceSort;
  hasAdjustment?: boolean;
};

/** `/financial/invoices/read`: the invoices inside one group, with server search, sort and filter. */
export async function fetchGroupInvoices(
  groupId: string,
  invoiceType: 1 | 2,
  { page = 1, searchKeyword = "", sort, hasAdjustment }: GroupInvoicesOptions = {},
): Promise<Paginated<GroupInvoiceRow>> {
  const body = await industryHttp<{ data?: unknown[]; meta?: Record<string, number> }>(
    "/financial/invoices/read",
    {
      params: {
        groupId,
        invoiceType,
        page,
        searchKeword: searchKeyword.trim() || undefined,
        sort,
        hasAdjustment: hasAdjustment === undefined ? undefined : String(hasAdjustment),
      },
      envelope: true,
    },
  );
  const list = Array.isArray(body?.data) ? body.data : [];
  const meta = body?.meta ?? {};
  return {
    items: list.map(toGroupInvoice),
    page: num(meta.current_page) || page,
    pageSize: num(meta.per_page) || list.length,
    total: num(meta.total_items) || list.length,
    totalPages: Math.max(1, num(meta.total_pages) || 1),
  };
}

export type InvoicesExportOptions = {
  groupId?: string;
  landId?: string;
  invoiceType?: 1 | 2;
  searchKeyword?: string;
  sort?: InvoiceSort;
  hasAdjustment?: boolean;
};

/** Excel export of the invoices that match the current filters. */
export async function exportInvoices({
  groupId,
  landId,
  invoiceType,
  searchKeyword = "",
  sort,
  hasAdjustment,
}: InvoicesExportOptions = {}): Promise<DownloadedFile> {
  return industryHttp<DownloadedFile>("/financial/invoices/export", {
    params: {
      groupId,
      landId,
      invoiceType,
      searchKeyword: searchKeyword.trim() || undefined,
      sort,
      hasAdjustment: hasAdjustment === undefined ? undefined : String(hasAdjustment),
    },
    responseType: "blob",
    includeContentDisposition: true,
  });
}

export async function exportGroupInvoices(
  groupId: string,
  invoiceType: 1 | 2,
  options: GroupInvoicesOptions = {},
): Promise<DownloadedFile> {
  return exportInvoices({ groupId, invoiceType, ...options });
}

export async function sendInvoiceOtp(): Promise<void> {
  await industryHttp<unknown>("/financial/invoices/bulk/sendOtp", { method: "POST" });
}

export type GenerateInvoicesInput = {
  invoiceType: 1 | 2;
  otpCode: string;
  invoiceDate: number;
  paymentDeadline: number;
  periodNumber: number;
};

export async function generateInvoices(input: GenerateInvoicesInput): Promise<void> {
  await industryHttp<unknown>("/financial/invoices/bulk/generateInvoices", {
    method: "POST",
    body: input,
  });
}

export type BulkGenerationState = {
  status: "running" | "done" | "failed";
  done: number;
  total: number;
  periodNumber: number;
  invoiceDate: string;
  fromDate: string;
  toDate: string;
  paymentDeadline: string;
  count: number;
};

export async function fetchBulkState(invoiceType: 1 | 2): Promise<BulkGenerationState> {
  const raw = asRecord(
    await industryHttp<unknown>("/financial/invoices/bulk/getState", { params: { invoiceType } }),
  );
  const statusText = String(raw.status ?? raw.state ?? raw.jobState ?? "").toLowerCase();
  const total = num(
    raw.totalInvoices ?? raw.total ?? raw.totalCount ?? raw.count ?? raw.totalItems ?? raw.itemsCount ?? raw.invoiceCount,
  );
  const done = num(
    raw.done ??
      raw.processed ??
      raw.processedCount ??
      raw.generated ??
      raw.generatedCount ??
      raw.createdCount ??
      raw.successCount ??
      raw.completed,
  );
  const failed =
    statusText.includes("fail") || statusText.includes("error") || Boolean(raw.isFailed);
  // With a numeric status only 3 means finished: the two counts can differ from each other,
  // so comparing them could end the job too early.
  const finished =
    typeof raw.status === "number"
      ? raw.status === 3
      :
        statusText.includes("done") ||
        statusText.includes("finish") ||
        statusText.includes("complete") ||
        statusText.includes("success") ||
        Boolean(raw.isFinished ?? raw.isDone ?? raw.isCompleted) ||
        (total > 0 && done >= total);
  return {
    status: failed ? "failed" : finished ? "done" : "running",
    done,
    total,
    periodNumber: num(raw.periodNumber ?? raw.period),
    invoiceDate: dateOf(raw.invoiceDate ?? raw.createdDate),
    fromDate: dateOf(raw.previousInvoiceDate ?? raw.fromDate ?? raw.startDate ?? raw.from ?? raw.periodFrom),
    toDate: dateOf(raw.toDate ?? raw.endDate ?? raw.to ?? raw.periodTo ?? raw.invoiceDate),
    paymentDeadline: dateOf(raw.paymentDeadline ?? raw.payDeadline ?? raw.deadline),
    count: num(raw.totalInvoices ?? raw.count ?? raw.totalCount ?? raw.invoiceCount ?? raw.total ?? raw.totalItems),
  };
}
