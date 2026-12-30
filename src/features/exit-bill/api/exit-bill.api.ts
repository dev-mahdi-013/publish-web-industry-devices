import { formatJalali } from "@/lib/date";
import type { DownloadedFile } from "@/lib/download";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import {
  cargoLabels,
  carModelLabels,
  exitBillStatusOf,
  type ExitBillRow,
  type PlateValue,
} from "../data";

type ApiLandMeta = {
  landId?: string;
  ownerName?: string;
  companyName?: string;
  codeId?: string;
  subCodeId?: string;
};

/**
 * An exit bill as the create endpoint takes it (`plaque`, `driverName`, `driverPhone`,
 * `carModel`, `cargo`, `cargoDetail`). The docs show no response body, so the read endpoints
 * are expected to answer with the same names; the other keys are fallbacks.
 */
type ApiExitBill = {
  _id: string;
  landMeta?: ApiLandMeta;
  /** «شماره اشتراک» of the issuer. */
  billNumber?: string;
  /** The company that issued the bill («نام شرکت صادر کننده»). */
  publisherName?: string;
  companyName?: string;
  landCodeId?: string;
  codeId?: string;
  subCodeId?: string;
  /** «23-ب-197-79»: two digits, letter, three digits, region. */
  plaque?: string;
  carModel?: number | string;
  /** Some read responses name the vehicle field differently. */
  carType?: number | string;
  vehicleType?: string;
  cargo?: number | string;
  /** Some read responses name the cargo field differently. */
  cargoType?: number | string;
  loadType?: string;
  cargoDetail?: string;
  driverName?: string;
  driverPhone?: string;
  approvedBy?: string;
  approvedByName?: string;
  acceptedByName?: string;
  accepted?: boolean;
  acceptedDate?: number;
  createdDate?: number;
  state?: number;
};

const EMPTY = "——";

const clockOf = (value: number | undefined) => {
  const iso = fromEpoch(value);
  if (!iso) return EMPTY;
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

const dateOf = (value: number | undefined) => formatJalali(fromEpoch(value));

/** Splits «23-ب-197-79» into the parts the plate badge draws. */
const toPlate = (value: string | undefined): PlateValue => {
  const parts = (value ?? "").split(/[-\s]+/).filter(Boolean);
  if (parts.length !== 4) {
    return { first: "", letter: "", second: "", region: "", raw: value ?? "" };
  }
  const [first, letter, second, region] = parts as [string, string, string, string];
  return { first, letter, second, region };
};

/** A named code (see `data.ts`), or the code itself when it has no name yet. */
const labelOf = (code: number | string | undefined, labels: Record<number, string>) => {
  if (code === undefined || code === null || code === "") return EMPTY;
  return labels[Number(code)] ?? String(code);
};

const toRow = (item: ApiExitBill, index: number): ExitBillRow => {
  const cargoLabel = labelOf(item.cargo ?? item.cargoType, cargoLabels);

  return {
  id: index,
  apiId: item._id,
  subscription:
    item.billNumber ??
    item.landMeta?.subCodeId ??
    item.landMeta?.codeId ??
    item.subCodeId ??
    item.landCodeId ??
    item.codeId ??
    EMPTY,
  issuer:
    item.publisherName ??
    item.landMeta?.ownerName ??
    item.landMeta?.companyName ??
    item.companyName ??
    EMPTY,
  plate: toPlate(item.plaque),
  vehicleType:
    item.vehicleType || labelOf(item.carModel ?? item.carType, carModelLabels),
  loadType:
    item.loadType ||
    (cargoLabel !== EMPTY ? cargoLabel : item.cargoDetail || EMPTY),
  loadDescription: item.cargoDetail || EMPTY,
  date: dateOf(item.createdDate),
  time: clockOf(item.createdDate),
  createdDate: item.createdDate,
  acceptedDate: item.acceptedDate,
  driverName: item.driverName || EMPTY,
  driverPhone: item.driverPhone || EMPTY,
  approvedBy: item.acceptedByName ?? item.approvedByName ?? item.approvedBy ?? EMPTY,
    status: exitBillStatusOf(item.createdDate, item.acceptedDate),
  };
};

export type ExitBillFilters = {
  carType?: number;
  cargoType?: number;
  state?: number;
  from?: number;
  to?: number;
  sort?: number;
};

async function fetchExitBillsByPath(
  path: string,
  page: number,
  searchKeyword: string,
  filters: ExitBillFilters = {},
): Promise<Paginated<ExitBillRow>> {
  const result = await industryPage<ApiExitBill, Omit<ExitBillRow, "id">>(
    path,
    { page, searchKeyword: searchKeyword.trim() || undefined, ...filters },
    (item) => {
      const { id: _id, ...row } = toRow(item, 0);
      return row;
    },
  );

  const offset = (result.page - 1) * (result.pageSize || result.items.length);

  return {
    ...result,
    items: result.items.map((row, index) => ({ ...row, id: offset + index })),
  };
}

/**
 * One page of the exit bills of the town; the search runs on the server through `searchKeyword`.
 */
export async function fetchExitBills(
  page = 1,
  searchKeyword = "",
  filters: ExitBillFilters = {},
): Promise<Paginated<ExitBillRow>> {
  return fetchExitBillsByPath("/tb/exitBills/read", page, searchKeyword, filters);
}

/** Excel export of the exit bills that match the current filters. */
/** Excel export of the guard's exit bills that match the current filters (`GET /guard/exitBills/export`). */
export async function exportGuardExitBills({
  searchKeyword = "",
  ...filters
}: ExitBillFilters & { searchKeyword?: string } = {}): Promise<DownloadedFile> {
  return industryHttp<DownloadedFile>("/guard/exitBills/export", {
    params: {
      searchKeyword: searchKeyword.trim() || undefined,
      ...filters,
    },
    responseType: "blob",
    includeContentDisposition: true,
  });
}

export async function exportExitBills({
  searchKeyword = "",
  ...filters
}: ExitBillFilters & { searchKeyword?: string } = {}): Promise<DownloadedFile> {
  return industryHttp<DownloadedFile>("/tb/exitBills/export", {
    params: {
      searchKeyword: searchKeyword.trim() || undefined,
      ...filters,
    },
    responseType: "blob",
    includeContentDisposition: true,
  });
}

/** The guard's pending and recent-accepted endpoints take only `searchKeyword`, so paging and the other filters run here. */
const GUARD_PAGE_SIZE = 20;

type GuardBillsEnvelope = { data?: ApiExitBill[] } | ApiExitBill[];

function filterGuardBills(items: ApiExitBill[], filters: ExitBillFilters): ApiExitBill[] {
  const filtered = items.filter((item) => {
    if (filters.carType !== undefined && Number(item.carModel ?? item.carType) !== filters.carType)
      return false;
    if (filters.cargoType !== undefined && Number(item.cargo ?? item.cargoType) !== filters.cargoType)
      return false;
    if (filters.from !== undefined && (item.createdDate ?? 0) < filters.from) return false;
    if (filters.to !== undefined && (item.createdDate ?? 0) > filters.to) return false;
    return true;
  });

  if (filters.sort === 1 || filters.sort === 2) {
    const direction = filters.sort === 1 ? -1 : 1;
    filtered.sort((a, b) => direction * ((a.createdDate ?? 0) - (b.createdDate ?? 0)));
  }
  return filtered;
}

async function fetchGuardBillsUnpaged(
  path: string,
  page: number,
  searchKeyword: string,
  filters: ExitBillFilters,
): Promise<Paginated<ExitBillRow>> {
  const body = await industryHttp<GuardBillsEnvelope>(path, {
    params: { searchKeyword: searchKeyword.trim() || undefined },
    envelope: true,
  });

  const data = Array.isArray(body) ? body : body?.data;
  const all = filterGuardBills(Array.isArray(data) ? data : [], filters);

  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / GUARD_PAGE_SIZE));
  const current = Math.min(Math.max(1, page), totalPages);
  const offset = (current - 1) * GUARD_PAGE_SIZE;

  return {
    items: all
      .slice(offset, offset + GUARD_PAGE_SIZE)
      .map((item, index) => {
        const { id: _id, ...row } = toRow(item, 0);
        return { ...row, id: offset + index };
      }),
    page: current,
    pageSize: GUARD_PAGE_SIZE,
    total,
    totalPages,
  };
}

export async function fetchGuardExitBills(
  page = 1,
  searchKeyword = "",
  filters: ExitBillFilters = {},
): Promise<Paginated<ExitBillRow>> {
  return fetchGuardBillsUnpaged("/guard/exitBills/pending/read", page, searchKeyword, filters);
}

export async function fetchGuardAcceptedExitBills(
  page = 1,
  searchKeyword = "",
  filters: ExitBillFilters = {},
): Promise<Paginated<ExitBillRow>> {
  return fetchGuardBillsUnpaged("/guard/exitBills/recentAccepted/read", page, searchKeyword, filters);
}

function applyExitBillInfo(row: ExitBillRow, item: ApiExitBill): ExitBillRow {
  const info = toRow({ ...item, _id: item?._id ?? row.apiId }, row.id);

  const pick = <K extends keyof ExitBillRow>(key: K): ExitBillRow[K] => {
    const value = info[key];
    return value === EMPTY || value === "" ? row[key] : value;
  };

  return {
    ...row,
    subscription: pick("subscription"),
    issuer: pick("issuer"),
    vehicleType: pick("vehicleType"),
    loadType: pick("loadType"),
    loadDescription: pick("loadDescription"),
    date: pick("date"),
    time: pick("time"),
    createdDate: info.createdDate ?? row.createdDate,
    acceptedDate: info.acceptedDate ?? row.acceptedDate,
    driverName: pick("driverName"),
    driverPhone: pick("driverPhone"),
    approvedBy: pick("approvedBy"),
    status: info.status.label === EMPTY ? row.status : info.status,
    plate: info.plate.first ? info.plate : row.plate,
  };
}

/** `GET /tb/exitBills/:id/readInfo`: the full record of one bill, for the details dialog. */
export async function fetchExitBillInfo(row: ExitBillRow): Promise<ExitBillRow> {
  const item = await industryHttp<ApiExitBill>(`/tb/exitBills/${row.apiId}/readInfo`);
  return applyExitBillInfo(row, item);
}

export async function fetchGuardExitBillInfo(row: ExitBillRow): Promise<ExitBillRow> {
  const item = await industryHttp<ApiExitBill>(`/guard/exitBills/${row.apiId}/info`);
  return applyExitBillInfo(row, item);
}

export async function acceptGuardExitBill(apiId: string): Promise<void> {
  await industryHttp<unknown>(`/guard/exitBills/${apiId}/accept`, { method: "POST" });
}

export async function undoGuardExitBillAccept(apiId: string): Promise<void> {
  await industryHttp<unknown>(`/guard/exitBills/${apiId}/undoAccept`, { method: "POST" });
}
