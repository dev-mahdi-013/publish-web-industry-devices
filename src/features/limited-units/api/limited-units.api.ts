import { industryHttp } from "@/lib/industry-http";
import type { LimitedUnitRow } from "../data";

type ApiLimitedLand = {
  _id: string;
  meterage?: number;
  codeId?: string;
  ownerName?: string;
  walletNegativeSince?: number;
  limitedAccess?: { endDate?: number; description?: string } | null;
};

const EMPTY = "——";

function debtDaysOf(timestamp?: number) {
  if (!timestamp) return null;
  return Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));
}

export async function fetchLimitedUnits(searchKeyword = ""): Promise<LimitedUnitRow[]> {
  const rows = await industryHttp<ApiLimitedLand[]>("/guard/lands/read/limited", {
    params: { searchKeyword: searchKeyword.trim() || undefined },
  });

  return (Array.isArray(rows) ? rows : []).map((item) => ({
    id: item._id,
    company: item.ownerName?.trim() || EMPTY,
    economicCode: item.codeId?.trim() || EMPTY,
    amount: item.meterage ?? 0,
    debtDays: debtDaysOf(item.walletNegativeSince),
    limitDescription: item.limitedAccess?.description?.trim() || null,
  }));
}
