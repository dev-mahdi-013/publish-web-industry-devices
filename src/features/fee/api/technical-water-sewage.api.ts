import type { WaterRow } from "@/features/contracts/data";
import type { BillStatusFilter } from "@/features/fee/data";
import { formatJalali } from "@/lib/date";
import type { DownloadedFile } from "@/lib/download";
import { compressImageFile } from "@/shared/lib/compressImageFile";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import type { TechnicalLandRow } from "@/features/dashboard/api/technical-lands.api";

type ApiLandMeta = {
  landId?: string;
  ownerName?: string;
  companyName?: string;
  ownerIdentityCodes?: { type?: string; data?: { nationalId?: string } };
  codeId?: string;
  subCodeId?: string;
  branchId?: string;
  branchSize?: number;
  branchDisplaySize?: string;
  personCount?: number;
};

type ApiWaterBill = {
  _id: string;
  landMeta?: ApiLandMeta;
  meter?: {
    currentMeterNumber?: number;
    previousMeterNumber?: number;
    manualUsage?: number;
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
    manualUsage?: number;
  };
  manualUsage?: number;
  workflow?: { kind?: string; data?: { userName?: string } }[];
  meterImage?: string;
  state?: number;
  createdDate?: number;
};

type ApiLandBranch = {
  _id?: string;
  displaySize?: string;
  size?: number;
  permittedWaterUsage?: number;
  lastMeterNum?: number;
};

type ApiLandCompanyDetail = {
  companyId?: string;
  companyLandId?: string;
  companyName?: string;
  ceoName?: string;
  identityCodes?: { type?: string; data?: { nationalId?: string } };
  industrialUse?: number;
  employeesCount?: number;
  isOwner?: boolean;
};

type ApiLandSearch = {
  _id: string;
  meterage?: number;
  codeId?: string;
  ownerName?: string;
  waterBranches?: ApiLandBranch[];
  personCount?: number;
  // Fields present in the /technical/lands/find response.
  companiesDetailed?: ApiLandCompanyDetail[];
  financialData?: {
    waterBranches?: ApiLandBranch[];
    subCodeId?: string;
  };
  location?: number[];
  negativeSince?: number;
  townId?: string;
  walletBalance?: number;
};

type ApiLandReading = {
  landMeta?: ApiLandMeta;
  meter?: { currentMeterNumber?: number };
  createdDate?: number;
};

export type TechnicalWaterBillRow = {
  id: string;
  company: string;
  code: string;
  landId?: string;
  branchId?: string;
  owner?: string;
  ownerNationalId?: string;
  previous: number;
  current: number;
  manualUsage: number;
  consumption: number;
  excess: number;
  agent: string;
  alerts: number;
  date: string;
  time: string;
  state?: number;
  imageId?: string;
  isBroken: boolean;
  isReset: boolean;
  isFirst: boolean;
  subscription: number;
  netSubscription: number;
  waterCost: number;
  excessCost: number;
  humanWaste: number;
  industrialWaste: number;
  humanWasteCost: number;
  industrialWasteCost: number;
  pollutionFines: number;
  sewageCost: number;
  branchSize?: number;
  branchDisplaySize?: string;
  personCount?: number;
};

export type TechnicalLandOptionBranch = {
  id: string;
  size: string;
  sizeValue?: number;
  permittedWaterUsage?: number;
  lastMeterNum?: number;
};

export type TechnicalLandOption = {
  id: string;
  code: string;
  owner: string;
  meterage: string;
  meterageValue?: number;
  personCount?: number;
  branches: TechnicalLandOptionBranch[];
};

export type TechnicalWaterMeterPayload = {
  landId?: string;
  branchId: string;
  meterNumber: number;
  meterIsBroken: boolean;
  manualUsage: number;
  resetMeter: boolean;
  meterImage: string;
};

const EMPTY = "——";

const dateOf = (value: number | undefined) => formatJalali(fromEpoch(value));
const clockOf = (value: number | undefined) => {
  const iso = fromEpoch(value);
  if (!iso) return EMPTY;
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

const stateByStatus: Record<BillStatusFilter | "notApplied", number> = {
  notApproved: 1,
  approved: 2,
  notApplied: 3,
};

const stateByValue: Record<number, "registered" | "approved" | "notApplied"> = {
  1: "registered",
  2: "approved",
  3: "notApplied",
};

function creatorOf(workflow: ApiWaterBill["workflow"]) {
  const creator = workflow?.find(
    (step) => /agent/i.test(step.kind ?? "") || /company/i.test(step.kind ?? ""),
  );
  if (/company/i.test(creator?.kind ?? "")) return "شرکت";
  if (/agent/i.test(creator?.kind ?? "")) return "مامور";
  return EMPTY;
}

export function waterRowOfBill(row: TechnicalWaterBillRow): WaterRow {
  return {
    owner: row.owner,
    ownerNationalId: row.ownerNationalId,
    previous: row.previous,
    current: row.current,
    consumption: row.consumption,
    excess: row.excess,
    agent: row.agent,
    status: stateByValue[row.state ?? 1] ?? "registered",
    alerts: row.alerts,
    date: row.date,
    time: row.time,
    isBroken: row.isBroken,
    isReset: row.isReset,
    isFirst: row.isFirst,
    subscription: row.subscription,
    netSubscription: row.netSubscription,
    waterCost: row.waterCost,
    excessCost: row.excessCost,
    humanWaste: row.humanWaste,
    industrialWaste: row.industrialWaste,
    humanWasteCost: row.humanWasteCost,
    industrialWasteCost: row.industrialWasteCost,
    pollutionFines: row.pollutionFines,
    sewageCost: row.sewageCost,
    state: row.state,
    imageId: row.imageId,
    branchSize: row.branchSize,
    branchDisplaySize: row.branchDisplaySize,
    personCount: row.personCount,
  };
}

export function landOfBill(row: TechnicalWaterBillRow): TechnicalLandRow {
  return {
    id: row.landId ?? row.id,
    code: row.code,
    meterage: EMPTY,
    owner: row.owner ?? row.company,
    branches: [],
  };
}

function toBillRow(item: ApiWaterBill): TechnicalWaterBillRow {
  const meta = item.landMeta ?? {};
  const isBroken = item.meter?.isBroken ?? false;
  const isReset = item.meter?.isReset ?? false;
  const manualUsage =
    item.meter?.manualUsage ??
    item.manualUsage ??
    item.calculation?.manualUsage ??
    (isBroken || isReset ? (item.calculation?.waterUsage ?? 0) : 0);
  return {
    id: item._id,
    company: meta.ownerName ?? meta.companyName ?? EMPTY,
    code: meta.subCodeId ?? meta.codeId ?? EMPTY,
    landId: meta.landId,
    branchId: meta.branchId,
    owner: meta.ownerName,
    ownerNationalId: meta.ownerIdentityCodes?.data?.nationalId,
    previous: item.meter?.previousMeterNumber ?? 0,
    current: item.meter?.currentMeterNumber ?? 0,
    manualUsage,
    consumption: item.calculation?.waterUsage ?? 0,
    excess: item.calculation?.excessWaterUsage ?? 0,
    agent: creatorOf(item.workflow),
    alerts: 0,
    date: dateOf(item.createdDate),
    time: clockOf(item.createdDate),
    state: item.state,
    imageId: item.meterImage,
    isBroken,
    isReset,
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
    branchSize: meta.branchSize,
    branchDisplaySize: meta.branchDisplaySize,
    personCount: meta.personCount,
  };
}

export type TechnicalWaterFilters = {
  branchSize?: number;
  from?: number;
  to?: number;
  hasExcessWaterUsage?: boolean;
  meterIsBroken?: boolean;
  meterIsReset?: boolean;
};

export type TechnicalBillStatus = BillStatusFilter | "notApplied" | "all";

export async function fetchTechnicalWaterBills(
  status: TechnicalBillStatus = "approved",
  searchKeyword = "",
  page = 1,
  sort = "",
  filters: TechnicalWaterFilters = {},
): Promise<Paginated<TechnicalWaterBillRow>> {
  const states = status === "all" ? [1, 2, 3] : [stateByStatus[status]];
  const parts = await Promise.all(
    states.map((state) =>
      industryPage<ApiWaterBill, TechnicalWaterBillRow>(
        "/technical/waterSewage/read",
        {
          page,
          state,
          searchKeyword: searchKeyword.trim() || undefined,
          sort: sort ? Number(sort) : undefined,
          ...filters,
        },
        toBillRow,
      ),
    ),
  );
  if (parts.length === 1) return parts[0]!;
  return {
    items: parts.flatMap((part) => part.items),
    page,
    pageSize: parts.reduce((sum, part) => sum + part.pageSize, 0),
    total: parts.reduce((sum, part) => sum + part.total, 0),
    totalPages: Math.max(1, ...parts.map((part) => part.totalPages)),
  };
}

/** Excel export of the technical water bills that match the current filters. */
export async function exportTechnicalWaterBills({
  state,
  searchKeyword = "",
  sort,
  filters = {},
}: {
  state?: number;
  searchKeyword?: string;
  sort?: number;
  filters?: TechnicalWaterFilters;
} = {}): Promise<DownloadedFile> {
  const booleanParam = (value: boolean | undefined) =>
    value === undefined ? undefined : String(value);
  return industryHttp<DownloadedFile>("/technical/waterSewage/export", {
    params: {
      state,
      searchKeyword: searchKeyword.trim() || undefined,
      sort,
      branchSize: filters.branchSize,
      from: filters.from,
      to: filters.to,
      hasExcessWaterUsage: booleanParam(filters.hasExcessWaterUsage),
      meterIsBroken: booleanParam(filters.meterIsBroken),
      meterIsReset: booleanParam(filters.meterIsReset),
    },
    responseType: "blob",
    includeContentDisposition: true,
  });
}

export async function searchTechnicalLandOptions(
  searchKeyword: string,
): Promise<TechnicalLandOption[]> {
  const body = await industryHttp<
    { data?: ApiLandSearch[] } | ApiLandSearch[]
  >("/technical/lands/find", {
    params: { searchKeyword: searchKeyword.trim() || undefined },
    envelope: true,
  });
  const data = Array.isArray(body) ? body : (body as { data?: ApiLandSearch[] })?.data;
  const rows = Array.isArray(data) ? data : [];
  const result: TechnicalLandOption[] = [];
  for (const land of rows) {
    const company = land.companiesDetailed?.[0];
    const financialBranches = land.financialData?.waterBranches ?? [];
    result.push({
      id: land._id,
      code:
        land.codeId?.trim() ||
        land.financialData?.subCodeId?.trim() ||
        company?.companyLandId?.trim() ||
        land._id,
      owner: company?.companyName?.trim() || company?.ceoName?.trim() || EMPTY,
      meterage:
        typeof land.meterage === "number"
          ? `${land.meterage.toLocaleString("en-US")} متر`
          : EMPTY,
      meterageValue: typeof land.meterage === "number" ? land.meterage : undefined,
      personCount: company?.employeesCount ?? land.personCount,
      branches: (financialBranches.length > 0 ? financialBranches : land.waterBranches ?? []).map(
        (branch, index) => ({
        id: branch._id ?? String(index),
        size: branch.displaySize?.trim() || EMPTY,
        sizeValue: branch.size,
        permittedWaterUsage: branch.permittedWaterUsage,
        lastMeterNum: branch.lastMeterNum,
      })),
    });
  }
  return result;
}

export async function fetchLandLastReadings(landId: string): Promise<Record<string, number>> {
  const readings: Record<string, number> = {};
  for (let page = 1; page <= 5; page += 1) {
    const result = await industryPage<ApiLandReading, ApiLandReading>(
      `/technical/lands/${landId}/waterSewage/read`,
      { page },
      (item) => item,
    );
    for (const item of result.items) {
      const branchId = item.landMeta?.branchId;
      const current = item.meter?.currentMeterNumber;
      if (branchId && typeof current === "number" && readings[branchId] === undefined) {
        readings[branchId] = current;
      }
    }
    if (page >= result.totalPages || result.items.length === 0) break;
  }
  return readings;
}

export async function uploadTechnicalMeterImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("image", await compressImageFile(file));
  const response = await industryHttp<{ data?: string } | string>(
    "/technical/waterSewage/meterImage/upload",
    { method: "POST", body: form },
  );
  if (typeof response === "string") return response;
  return response?.data ?? "";
}

export async function fetchTechnicalMeterImageUrl(imageId: string): Promise<string | null> {
  const body = await industryHttp<{ data?: string }>(
    `/technical/waterSewage/meterImage/${imageId}/getUrl`,
    { envelope: true },
  );
  return body?.data ?? null;
}

export async function addTechnicalWaterBill(payload: TechnicalWaterMeterPayload) {
  return industryHttp<unknown>("/technical/waterSewage/add", {
    method: "POST",
    body: payload,
  });
}

export async function updateTechnicalWaterBill(
  itemId: string,
  payload: TechnicalWaterMeterPayload,
) {
  return industryHttp<unknown>(`/technical/waterSewage/${itemId}/update`, {
    method: "POST",
    body: {
      branchId: payload.branchId,
      meterNumber: payload.meterNumber,
      meterIsBroken: payload.meterIsBroken,
      manualUsage: payload.manualUsage,
      resetMeter: payload.resetMeter,
      meterImage: payload.meterImage,
    },
  });
}

export async function deleteTechnicalWaterBill(itemId: string) {
  return industryHttp<unknown>(`/technical/waterSewage/${itemId}/delete`, {
    method: "POST",
  });
}
