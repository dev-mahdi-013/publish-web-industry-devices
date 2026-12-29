import type {
  WasteStatus,
  WastewaterAlertStatus,
} from "@/features/contracts/data";
import { formatJalali } from "@/lib/date";
import type { DownloadedFile } from "@/lib/download";
import {
  fromEpoch,
  industryHttp,
  industryPage,
  type IndustryListParams,
} from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import type { AlertBillRow, BillRow, BillStatusFilter, WasteBillRow } from "../data";

/** The company and the contract number of the land a bill belongs to. */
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
  meterImage?: string;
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
    waterUsageCost?: number;
    excessWaterUsageCost?: number;
    waterUsageSumCost?: number;
    netOurSub?: number;
    humanWaste?: number;
    industrialWaste?: number;
    humanWasteCost?: number;
    industrialWasteCost?: number;
    sewageSumMonthCost?: number;
    pollutionFines?: number;
    sewageFinalCost?: number;
    waterSewageFinalCost?: number;
  };
  workflow?: { kind?: string; data?: { userName?: string } }[];
  state?: number;
  createdDate?: number;
};

type ApiWasteBill = {
  _id: string;
  landMeta?: ApiLandMeta;
  garbageCount?: number;
  wasteCount?: number;
  garbageCost?: number;
  wasteCost?: number;
  state?: number;
  createdDate?: number;
};

type ApiWarnBill = {
  _id: string;
  landId?: string;
  landCodeId?: string;
  companyName?: string;
  agentName?: string;
  description?: string;
  state?: number;
  createdDate?: number;
};

const WASTE_STATES: Record<number, WasteStatus> = {
  1: "registered",
  2: "approved",
  3: "notApplied",
};

const ALERT_STATES: Record<number, WastewaterAlertStatus> = {
  1: "registered",
  2: "approved",
  3: "notApplied",
};

const MAX_PAGES = 20;
const EMPTY = "——";

const clockOf = (value: number | undefined) => {
  const iso = fromEpoch(value);
  if (!iso) return EMPTY;
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

const dateOf = (value: number | undefined) => formatJalali(fromEpoch(value));

const landMetaOf = (item: { landMeta?: ApiLandMeta }) => item.landMeta ?? {};

/** Row ids that stay unique across the pages a pager or the mobile feed reads. */
function withRowIds<T extends object>(result: Paginated<T>): Paginated<T & { id: number }> {
  const offset = (result.page - 1) * (result.pageSize || result.items.length);
  return {
    ...result,
    items: result.items.map((row, index) => ({ ...row, id: offset + index })),
  };
}

/** Reads every page of a town list, for the totals the dashboard needs. */
async function readAllPages<T>(path: string, params: IndustryListParams = {}) {
  const rows: T[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<T, T>(path, { ...params, page }, (item) => item);
    rows.push(...result.items);
    if (page >= result.totalPages) break;
  }

  return rows;
}

/** The `state` values the water list understands: 1 = registered, 2 = approved, 3 = not applied. */
const WATER_STATE_BY_STATUS = {
  approved: 2,
  notApproved: 1,
} as const;

/** Every water bill of one state. The endpoint rejects a request without `state`. */
export async function readWaterBillsByState(state: number, searchKeyword?: string) {
  return readAllPages<ApiWaterBill>("/tb/waterSewage/read", { state, searchKeyword });
}

/** The states the town lists are split into: 1 = registered, 2 = approved, 3 = not applied. */
const ALL_STATES = [1, 2, 3] as const;

/**
 * The states each status filter needs, so a view reads only what it shows, in one request:
 * approved is state 2; not approved is registered (1). The list endpoints take a single
 * `state`, so "not applied" (3) is not read here.
 */
const STATES_BY_STATUS: Record<BillStatusFilter, readonly number[]> = {
  approved: [2],
  notApproved: [1],
};

/** Reads a town list for the given states, merged and de-duplicated by id. The endpoints reject a request without `state`. */
async function readAllStates<T extends { _id: string }>(
  path: string,
  states: readonly number[] = ALL_STATES,
  searchKeyword?: string,
): Promise<T[]> {
  const lists = await Promise.all(
    states.map((state) => readAllPages<T>(path, { state, searchKeyword })),
  );
  const byId = new Map<string, T>();
  for (const list of lists) for (const item of list) byId.set(item._id, item);
  return [...byId.values()];
}

/** Water bills of every state (used by the dashboard totals). */
export async function readAllWaterBills() {
  return readAllStates<ApiWaterBill>("/tb/waterSewage/read");
}

/** Waste bills of every state, or only the ones a status filter shows. */
export async function readAllWasteBills(states?: readonly number[], searchKeyword?: string) {
  return readAllStates<ApiWasteBill>("/tb/garbageWaste/read", states, searchKeyword);
}

/** The number of waste bills, from the totals of one page per state (no rows are read). */
export async function countWasteBills() {
  const totals = await Promise.all(
    ALL_STATES.map(async (state) => {
      const result = await industryPage<unknown, number>(
        "/tb/garbageWaste/read",
        { page: 1, state },
        () => 0,
      );
      return result.total;
    }),
  );
  return totals.reduce((sum, total) => sum + total, 0);
}

/** Warns of every state, or only the ones a status filter shows. */
export async function readAllWarns(states?: readonly number[], searchKeyword?: string) {
  return readAllStates<ApiWarnBill>("/tb/warns/read", states, searchKeyword);
}

const mapWaterBill = (item: ApiWaterBill): Omit<BillRow, "id"> => ({
    apiId: item._id,
    company: landMetaOf(item).ownerName ?? landMetaOf(item).companyName ?? EMPTY,
    code: landMetaOf(item).subCodeId ?? landMetaOf(item).codeId ?? EMPTY,
    owner: landMetaOf(item).ownerName,
    ownerNationalId: landMetaOf(item).ownerIdentityCodes?.data?.nationalId,
    state: item.state,
    previous: item.meter?.previousMeterNumber ?? 0,
    current: item.meter?.currentMeterNumber ?? 0,
    consumption: item.calculation?.waterUsage ?? 0,
    excess: item.calculation?.excessWaterUsage ?? 0,
    agent: (() => {
      const creator = item.workflow?.find(
        (step) =>
          /agent/i.test(step.kind ?? "") || /company/i.test(step.kind ?? ""),
      );
      if (/company/i.test(creator?.kind ?? "")) return "شرکت";
      if (/agent/i.test(creator?.kind ?? "")) return "مامور";
      return EMPTY;
    })(),
    imageId: item.meterImage,
    isBroken: item.meter?.isBroken,
    isReset: item.meter?.isReset,
    isFirst: item.meter?.isFirst,
    alerts: 0,
    subscription: item.calculation?.ourSub,
    netSubscription: item.calculation?.netOurSub,
    waterCost: item.calculation?.waterUsageCost,
    excessCost: item.calculation?.excessWaterUsageCost,
    humanWaste: item.calculation?.humanWaste,
    industrialWaste: item.calculation?.industrialWaste,
    humanWasteCost: item.calculation?.humanWasteCost,
    industrialWasteCost: item.calculation?.industrialWasteCost,
    pollutionFines: item.calculation?.pollutionFines,
    sewageCost: item.calculation?.sewageFinalCost,
    branchSize: landMetaOf(item).branchSize,
    branchDisplaySize: landMetaOf(item).branchDisplaySize,
    personCount: landMetaOf(item).personCount,
    date: dateOf(item.createdDate),
    time: clockOf(item.createdDate),
});

/** «آب و فاضلاب»: one page of the latest reading of every land with its consumption and excess. */
export type WaterBillFilters = {
  hasExcessWaterUsage?: boolean;
  meterIsBroken?: boolean;
  meterIsReset?: boolean;
};

export async function fetchWaterBills(
  status: BillStatusFilter | "all" = "approved",
  searchKeyword = "",
  page = 1,
  financial = false,
  sort = "",
  filters: WaterBillFilters = {},
): Promise<Paginated<BillRow>> {
  const path = financial ? "/financial/waterSewage/read" : "/tb/waterSewage/read";
  const params = {
    page,
    searchKeyword: searchKeyword.trim() || undefined,
    sort: sort ? Number(sort) : undefined,
    ...filters,
  };

  if (status === "all") {
    const parts = await Promise.all(
      ([1, 2] as const).map((state) =>
        industryPage<ApiWaterBill, Omit<BillRow, "id">>(path, { ...params, state }, mapWaterBill),
      ),
    );
    return withRowIds({
      items: parts.flatMap((part) => part.items),
      page,
      pageSize: parts.reduce((sum, part) => sum + part.pageSize, 0),
      total: parts.reduce((sum, part) => sum + part.total, 0),
      totalPages: Math.max(1, ...parts.map((part) => part.totalPages)),
    });
  }

  const result = await industryPage<ApiWaterBill, Omit<BillRow, "id">>(
    path,
    { ...params, state: WATER_STATE_BY_STATUS[status] },
    mapWaterBill,
  );

  return withRowIds(result);
}

/** Excel export of the water bills that match the current filters. */
export async function exportWaterBills({
  state,
  landId,
  searchKeyword = "",
  sort,
  filters = {},
}: {
  state?: number;
  landId?: string;
  searchKeyword?: string;
  sort?: number;
  filters?: WaterBillFilters;
} = {}): Promise<DownloadedFile> {
  return industryHttp<DownloadedFile>("/financial/waterSewage/export", {
    params: {
      state,
      landId,
      searchKeyword: searchKeyword.trim() || undefined,
      sort,
      hasExcessWaterUsage: filters.hasExcessWaterUsage ? "true" : undefined,
      meterIsBroken: filters.meterIsBroken ? "true" : undefined,
      meterIsReset: filters.meterIsReset ? "true" : undefined,
    },
    responseType: "blob",
    includeContentDisposition: true,
  });
}

/** Excel export of the waste bills that match the current filters. */
export async function exportWasteBills({
  state,
  landId,
  searchKeyword = "",
  sort,
}: {
  state?: number;
  landId?: string;
  searchKeyword?: string;
  sort?: number;
} = {}): Promise<DownloadedFile> {
  return industryHttp<DownloadedFile>("/financial/garbageWaste/export", {
    params: {
      state,
      landId,
      searchKeyword: searchKeyword.trim() || undefined,
      sort,
    },
    responseType: "blob",
    includeContentDisposition: true,
  });
}

/** «زباله و نخاله»: one page of the counts and costs of every land. */
export async function fetchWasteBills(
  status: BillStatusFilter = "approved",
  searchKeyword = "",
  page = 1,
  financial = false,
): Promise<Paginated<WasteBillRow>> {
  const result = await industryPage<ApiWasteBill, Omit<WasteBillRow, "id">>(
    financial ? "/financial/garbageWaste/read" : "/tb/garbageWaste/read",
    { page, state: STATES_BY_STATUS[status][0], searchKeyword: searchKeyword.trim() || undefined },
    (item) => ({
      apiId: item._id,
      company: landMetaOf(item).ownerName ?? landMetaOf(item).companyName ?? EMPTY,
      code: landMetaOf(item).subCodeId ?? landMetaOf(item).codeId ?? EMPTY,
      wasteCount: item.garbageCount ?? 0,
      debrisCount: item.wasteCount ?? 0,
      wasteCost: item.garbageCost ?? 0,
      debrisCost: item.wasteCost ?? 0,
      status: WASTE_STATES[item.state ?? 1] ?? "registered",
      date: dateOf(item.createdDate),
    }),
  );

  return withRowIds(result);
}

/** «اخطارهای فاضلاب»: one page of the warns the inspectors registered for the lands. */
export async function fetchAlertBills(
  status: BillStatusFilter = "approved",
  searchKeyword = "",
  page = 1,
): Promise<Paginated<AlertBillRow>> {
  const result = await industryPage<ApiWarnBill, Omit<AlertBillRow, "id">>(
    "/tb/warns/read",
    { page, state: STATES_BY_STATUS[status][0], searchKeyword: searchKeyword.trim() || undefined },
    (item) => ({
      apiId: item._id,
      company: item.companyName ?? EMPTY,
      code: item.landCodeId ?? EMPTY,
      agent: item.agentName ?? EMPTY,
      description: item.description ?? EMPTY,
      status: ALERT_STATES[item.state ?? 1] ?? "registered",
      date: dateOf(item.createdDate),
    }),
  );

  return withRowIds(result);
}

/**
 * `POST /financial/garbageWaste/updateState` approves the selected financial waste bills.
 */
export async function approveWasteBills(ids: string[]) {
  return industryHttp<unknown>("/financial/garbageWaste/updateState", {
    method: "POST",
    body: { toState: 2, itemIds: ids },
  });
}

/**
 * `POST /financial/waterSewage/updateState` approves the selected financial water bills
 * (`toState: 2` on the financial endpoint).
 */
export async function approveWaterBills(ids: string[]) {
  return industryHttp<unknown>("/financial/waterSewage/updateState", {
    method: "POST",
    body: { toState: 2, itemIds: ids },
  });
}

/**
 * `POST /tb/warns/updateState` moves warns to a new state. Accepted is 2 in the warns list
 * (1 waiting, 2 accepted, 3 attached), so approving sends `toState: 2`.
 */
export async function approveWarns(ids: string[]) {
  return industryHttp<unknown>("/tb/warns/updateState", {
    method: "POST",
    body: { toState: 2, itemIds: ids },
  });
}
