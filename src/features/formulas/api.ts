import { industryHttp } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import type { FormulaTabId } from "./data";

const endpoints: Record<FormulaTabId, string> = {
  water: "createWaterSewage",
  waste: "createGarbageWaste",
  monthly: "createMonthlyService",
};

export function saveFormulas(type: FormulaTabId, body: Record<string, string>) {
  return industryHttp<unknown>(`/financial/formulas/${endpoints[type]}`, {
    method: "POST",
    body,
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

type ApiFormulaRecord = {
  _id: string;
  zone: number;
  formulas: Record<string, string>;
  createdDate: number;
  creatorName?: string;
};

const zones: Record<FormulaTabId, number> = { water: 1, waste: 2, monthly: 3 };

export type FormulaListRow = {
  id: string;
  name: string;
  createdAt: string;
};

export async function listFormulas(type: FormulaTabId, page = 1): Promise<Paginated<FormulaListRow>> {
  const result = await industryHttp<{
    data: ApiFormulaRecord[];
    meta?: { total_items: number; total_pages: number; current_page: number; per_page: number };
  } | ApiFormulaRecord[]>(`/financial/formulas/read?zone=${zones[type]}&page=${page}`, { envelope: true });

  const records = Array.isArray(result) ? result : result?.data ?? [];
  const meta = Array.isArray(result) ? undefined : result?.meta;

  return {
    items: records.map((item) => ({
      id: item._id,
      name: item.creatorName ?? "فرمول",
      createdAt: item.createdDate ? new Date(item.createdDate).toLocaleDateString("fa-IR") : "—",
    })),
    page: meta?.current_page ?? page,
    pageSize: meta?.per_page ?? records.length,
    total: meta?.total_items ?? records.length,
    totalPages: Math.max(1, meta?.total_pages ?? 1),
  };
}

export async function readFormulas(type: FormulaTabId, id?: string) {
  if (id === "new") return {};
  if (id && /^[a-f0-9]{24}$/i.test(id)) {
    const record = await industryHttp<ApiFormulaRecord>(`/financial/formulas/${id}`);
    return record?.formulas ?? {};
  }
  const records = await industryHttp<ApiFormulaRecord[]>(
    `/financial/formulas/read?zone=${zones[type]}&page=1`,
  );
  const latest = [...(records ?? [])].sort((a, b) => b.createdDate - a.createdDate)[0];
  return latest?.formulas ?? {};
}
