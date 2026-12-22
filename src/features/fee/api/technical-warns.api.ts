import type { BillStatusFilter } from "@/features/fee/data";
import { formatJalali } from "@/lib/date";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";

type ApiWarn = {
  _id: string;
  landId?: string;
  landCodeId?: string;
  companyName?: string;
  agentName?: string;
  description?: string;
  createdDate?: number;
};

export type TechnicalWarnRow = {
  id: string;
  landId?: string;
  company: string;
  code: string;
  agent: string;
  description: string;
  date: string;
};

export type TechnicalWarnPayload = { landId?: string; description: string };

const EMPTY = "——";
const BASE = "/technical/warns";

export function fetchTechnicalWarns(
  status: BillStatusFilter,
  searchKeyword = "",
  page = 1,
): Promise<Paginated<TechnicalWarnRow>> {
  return industryPage<ApiWarn, TechnicalWarnRow>(
    `${BASE}/read`,
    { page, state: status === "approved" ? 2 : 1, searchKeyword: searchKeyword.trim() || undefined },
    (item) => ({
      id: item._id,
      landId: item.landId,
      company: item.companyName ?? EMPTY,
      code: item.landCodeId ?? EMPTY,
      agent: item.agentName?.trim() || EMPTY,
      description: item.description ?? "",
      date: formatJalali(fromEpoch(item.createdDate)),
    }),
  );
}

export const addTechnicalWarn = (body: TechnicalWarnPayload) =>
  industryHttp<unknown>(`${BASE}/add`, {
    method: "POST",
    body,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });

export const updateTechnicalWarn = (id: string, body: TechnicalWarnPayload) =>
  industryHttp<unknown>(`${BASE}/${id}/update`, { method: "POST", body });

export const deleteTechnicalWarn = (id: string) =>
  industryHttp<unknown>(`${BASE}/${id}/delete`, { method: "POST" });
