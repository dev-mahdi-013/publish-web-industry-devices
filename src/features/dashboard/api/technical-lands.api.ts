import type { WaterRow, WasteRow, WastewaterAlertRow } from "@/features/contracts/data";
import { formatJalali } from "@/lib/date";
import { fromEpoch, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";

type ApiWaterBranch = {
  _id?: string;
  size?: number;
  displaySize?: string;
  permittedWaterUsage?: number;
};

type ApiTechnicalLand = {
  _id: string;
  meterage?: number;
  codeId?: string;
  ownerName?: string;
  waterBranches?: ApiWaterBranch[];
};

type ApiLandMeta = {
  ownerName?: string;
  ownerIdentityCodes?: { type?: string; data?: { nationalId?: string } };
  branchSize?: number;
  branchDisplaySize?: string;
  personCount?: number;
};

type ApiLandWater = {
  _id: string;
  landMeta?: ApiLandMeta;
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
  workflow?: { kind?: string; data?: { userName?: string } }[];
  meterImage?: string;
  state?: number;
  createdDate?: number;
};

type ApiLandWaste = {
  _id: string;
  garbageCount?: number;
  wasteCount?: number;
  garbageCost?: number;
  wasteCost?: number;
  state?: number;
  createdDate?: number;
};

type ApiLandWarn = {
  _id: string;
  agentName?: string;
  description?: string;
  state?: number;
  createdDate?: number;
};

export type TechnicalLandBranch = {
  id: string;
  size: string;
  usage: string;
};

export type TechnicalLandRow = {
  id: string;
  code: string;
  meterage: string;
  owner: string;
  branches: TechnicalLandBranch[];
};

const EMPTY = "——";
const MAX_PAGES = 20;

const dateOf = (value: number | undefined) => formatJalali(fromEpoch(value));
const clockOf = (value: number | undefined) => {
  const iso = fromEpoch(value);
  if (!iso) return EMPTY;
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

const stateByValue: Record<number, "registered" | "approved" | "notApplied"> = {
  1: "registered",
  2: "approved",
  3: "notApplied",
};

function creatorOf(workflow: ApiLandWater["workflow"]) {
  const creator = workflow?.find(
    (step) =>
      /agent/i.test(step.kind ?? "") || /company/i.test(step.kind ?? ""),
  );
  if (/company/i.test(creator?.kind ?? "")) return "شرکت";
  if (/agent/i.test(creator?.kind ?? "")) return "مامور";
  return EMPTY;
}

function branchOf(branch: ApiWaterBranch, index: number): TechnicalLandBranch {
  return {
    id: branch._id ?? String(index),
    size: branch.displaySize?.trim() || EMPTY,
    usage:
      typeof branch.permittedWaterUsage === "number"
        ? `${branch.permittedWaterUsage.toLocaleString("en-US")} m³`
        : EMPTY,
  };
}

function toRow(land: ApiTechnicalLand): TechnicalLandRow {
  return {
    id: land._id,
    code: land.codeId?.trim() || EMPTY,
    meterage:
      typeof land.meterage === "number"
        ? `${land.meterage.toLocaleString("en-US")} متر`
        : EMPTY,
    owner: land.ownerName?.trim() || EMPTY,
    branches: (land.waterBranches ?? []).map(branchOf),
  };
}

function toWaterRow(item: ApiLandWater): WaterRow {
  return {
    owner: item.landMeta?.ownerName,
    ownerNationalId: item.landMeta?.ownerIdentityCodes?.data?.nationalId,
    previous: item.meter?.previousMeterNumber ?? 0,
    current: item.meter?.currentMeterNumber ?? 0,
    consumption: item.calculation?.waterUsage ?? 0,
    excess: item.calculation?.excessWaterUsage ?? 0,
    agent: creatorOf(item.workflow),
    status: stateByValue[item.state ?? 1] ?? "registered",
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
    branchDisplaySize: item.landMeta?.branchDisplaySize,
    personCount: item.landMeta?.personCount,
  };
}

function toWasteRow(item: ApiLandWaste): WasteRow {
  return {
    wasteCount: item.garbageCount ?? 0,
    debrisCount: item.wasteCount ?? 0,
    wasteCost: item.garbageCost ?? 0,
    debrisCost: item.wasteCost ?? 0,
    status: stateByValue[item.state ?? 1] ?? "registered",
    date: dateOf(item.createdDate),
  };
}

function toWarnRow(item: ApiLandWarn): WastewaterAlertRow {
  return {
    agent: item.agentName?.trim() || EMPTY,
    description: item.description?.trim() || EMPTY,
    status: stateByValue[item.state ?? 1] ?? "registered",
    date: dateOf(item.createdDate),
  };
}

export async function fetchTechnicalLands(
  page = 1,
  searchKeyword = "",
): Promise<Paginated<TechnicalLandRow>> {
  return industryPage<ApiTechnicalLand, TechnicalLandRow>(
    "/technical/lands/read",
    { page, searchKeyword: searchKeyword.trim() || undefined },
    toRow,
  );
}

export async function fetchTechnicalLandByCode(code: string): Promise<TechnicalLandRow | null> {
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await industryPage<ApiTechnicalLand, TechnicalLandRow>(
      "/technical/lands/read",
      { page, searchKeyword: code },
      toRow,
    );
    const found = result.items.find((land) => land.code === code);
    if (found) return found;
    if (page >= result.totalPages || result.items.length === 0) break;
  }
  return null;
}

export async function fetchTechnicalLandWater(
  landId: string,
  page = 1,
): Promise<Paginated<WaterRow>> {
  return industryPage<ApiLandWater, WaterRow>(
    `/technical/lands/${landId}/waterSewage/read`,
    { page },
    toWaterRow,
  );
}

export async function fetchTechnicalLandWaste(
  landId: string,
  page = 1,
): Promise<Paginated<WasteRow>> {
  return industryPage<ApiLandWaste, WasteRow>(
    `/technical/lands/${landId}/garbageWaste/read`,
    { page },
    toWasteRow,
  );
}

export async function fetchTechnicalLandWarns(
  landId: string,
  page = 1,
): Promise<Paginated<WastewaterAlertRow>> {
  return industryPage<ApiLandWarn, WastewaterAlertRow>(
    `/technical/lands/${landId}/warns/read`,
    { page },
    toWarnRow,
  );
}
