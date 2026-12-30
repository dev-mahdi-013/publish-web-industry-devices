import type { WasteStatus } from "@/features/contracts/data";
import type { BillStatusFilter } from "@/features/fee/data";
import { formatJalali } from "@/lib/date";
import type { DownloadedFile } from "@/lib/download";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";

type ApiWasteLandMeta = {
  landId?: string;
  ownerName?: string;
  companyName?: string;
  codeId?: string;
  subCodeId?: string;
};

type ApiWasteWorkflow = {
  kind?: string;
  data?: {
    userName?: string;
    garbageCount?: number;
    wasteCount?: number;
    date?: number;
  };
};

type ApiGarbageWaste = {
  _id: string;
  landMeta?: ApiWasteLandMeta;
  garbageCount?: number;
  wasteCount?: number;
  garbageCost?: number;
  wasteCost?: number;
  workflow?: ApiWasteWorkflow[];
  state?: number;
  createdDate?: number;
};

export type TechnicalWasteHistoryRow = {
  agent: string;
  garbageCount: number;
  wasteCount: number;
  kind: string;
  date: string;
};

export type TechnicalWasteRow = {
  id: string;
  landId?: string;
  company: string;
  code: string;
  garbageCount: number;
  wasteCount: number;
  garbageCost: number;
  wasteCost: number;
  status: WasteStatus;
  state?: number;
  date: string;
  history: TechnicalWasteHistoryRow[];
};

export type TechnicalWastePayload = {
  landId?: string;
  garbageCount: number;
  wasteCount: number;
};

const EMPTY = "——";

const dateOf = (value: number | undefined) => formatJalali(fromEpoch(value));

const stateByStatus: Record<BillStatusFilter | "notApplied", number> = {
  notApproved: 1,
  approved: 2,
  notApplied: 3,
};

const stateByValue: Record<number, WasteStatus> = {
  1: "registered",
  2: "approved",
  3: "notApplied",
};

function toWasteRow(item: ApiGarbageWaste): TechnicalWasteRow {
  const meta = item.landMeta ?? {};
  return {
    id: item._id,
    landId: meta.landId,
    company: meta.ownerName ?? meta.companyName ?? EMPTY,
    code: meta.codeId ?? meta.subCodeId ?? EMPTY,
    garbageCount: item.garbageCount ?? 0,
    wasteCount: item.wasteCount ?? 0,
    garbageCost: item.garbageCost ?? 0,
    wasteCost: item.wasteCost ?? 0,
    status: stateByValue[item.state ?? 1] ?? "registered",
    state: item.state,
    date: dateOf(item.createdDate),
    history: (item.workflow ?? []).map((step) => ({
      agent: step.data?.userName?.trim() || EMPTY,
      garbageCount: step.data?.garbageCount ?? 0,
      wasteCount: step.data?.wasteCount ?? 0,
      kind: step.kind ?? "",
      date: dateOf(step.data?.date),
    })),
  };
}

export type TechnicalWasteFilters = {
  from?: number;
  to?: number;
};

export type TechnicalWasteStatus = BillStatusFilter | "notApplied" | "all";

export async function fetchTechnicalWasteBills(
  status: TechnicalWasteStatus = "approved",
  searchKeyword = "",
  page = 1,
  sort = "",
  filters: TechnicalWasteFilters = {},
): Promise<Paginated<TechnicalWasteRow>> {
  const states = status === "all" ? [1, 2, 3] : [stateByStatus[status]];
  const parts = await Promise.all(
    states.map((state) =>
      industryPage<ApiGarbageWaste, TechnicalWasteRow>(
        "/technical/garbageWaste/read",
        {
          page,
          state,
          searchKeyword: searchKeyword.trim() || undefined,
          sort: sort ? Number(sort) : undefined,
          ...filters,
        },
        toWasteRow,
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

/** Excel export of the technical waste bills that match the current filters. */
export async function exportTechnicalWasteBills({
  state,
  searchKeyword = "",
  sort,
  from,
  to,
}: {
  state?: number;
  searchKeyword?: string;
  sort?: number;
  from?: number;
  to?: number;
} = {}): Promise<DownloadedFile> {
  return industryHttp<DownloadedFile>("/technical/garbageWaste/export", {
    params: {
      state,
      searchKeyword: searchKeyword.trim() || undefined,
      sort,
      from,
      to,
    },
    responseType: "blob",
    includeContentDisposition: true,
  });
}

export async function addTechnicalWaste(payload: TechnicalWastePayload) {
  return industryHttp<unknown>("/technical/garbageWaste/add", {
    method: "POST",
    body: payload,
  });
}

export async function updateTechnicalWaste(itemId: string, payload: TechnicalWastePayload) {
  return industryHttp<unknown>(`/technical/garbageWaste/${itemId}/update`, {
    method: "POST",
    body: payload,
  });
}

export async function deleteTechnicalWaste(itemId: string) {
  return industryHttp<unknown>(`/technical/garbageWaste/${itemId}/delete`, {
    method: "POST",
  });
}
