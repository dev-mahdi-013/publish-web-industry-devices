import { formatJalali } from "@/lib/date";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import {
  cargoLabels,
  carModelLabels,
  exitBillStatusByState,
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

const MAX_PAGES = 20;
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
  driverName: item.driverName || EMPTY,
  driverPhone: item.driverPhone || EMPTY,
  approvedBy: item.acceptedByName ?? item.approvedByName ?? item.approvedBy ?? EMPTY,
    status: item.accepted || item.acceptedDate
      ? { label: "تایید شده", tone: "success" }
      : (exitBillStatusByState[item.state ?? 1] ?? {
          label: item.state === undefined ? "ثبت شده" : String(item.state),
          tone: "neutral",
        }),
  };
};

/**
 * Every exit bill of the town, read page by page so the pager of the table stays client-side.
 * The search runs on the server through `searchKeyword`.
 */
export async function fetchExitBills(searchKeyword = ""): Promise<ExitBillRow[]> {
  const items: ApiExitBill[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiExitBill, ApiExitBill>(
      "/tb/exitBills/read",
      { page, searchKeyword: searchKeyword.trim() || undefined },
      (item) => item,
    );
    items.push(...result.items);
    if (page >= result.totalPages) break;
  }

  return items.map(toRow);
}

/** `GET /tb/exitBills/:id/readInfo`: the full record of one bill, for the details dialog. */
export async function fetchExitBillInfo(row: ExitBillRow): Promise<ExitBillRow> {
  const item = await industryHttp<ApiExitBill>(`/tb/exitBills/${row.apiId}/readInfo`);
  const info = toRow({ ...item, _id: item?._id ?? row.apiId }, row.id);

  // The info may leave out what the list already showed, so an empty value keeps the row's.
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
    driverName: pick("driverName"),
    driverPhone: pick("driverPhone"),
    approvedBy: pick("approvedBy"),
    status: info.status.label === EMPTY ? row.status : info.status,
    plate: info.plate.first ? info.plate : row.plate,
  };
}
