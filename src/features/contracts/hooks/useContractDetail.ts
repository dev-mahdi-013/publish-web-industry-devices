import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { type PageControl, usePagedTab, useServerList } from "@/shared/hooks/useServerPagination";
import {
  companyRowsOf,
  fetchInvoices,
  fetchLandByCode,
  fetchLedgerRows,
  fetchPayReceipts,
  fetchWasteRows,
  fetchWaterRows,
  fetchWastewaterAlertRows,
} from "../api/contracts.api";
import type { Contract } from "../data";

/** The land behind a contract code, including its id for the tab queries. */
export function useContractDetail(code: string) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const isFinancial = useIsFinancialAgent();

  const landQuery = useQuery({
    queryKey: ["industry", "land", code, roleId],
    queryFn: () => fetchLandByCode(code, isFinancial),
    enabled: Boolean(code),
  });

  const land = landQuery.data ?? null;
  const landId = land?._id ?? null;

  const ownerCompany = land?.companiesDetailed?.find((company) => company.isOwner) ?? land?.companiesDetailed?.[0];

  const contract: Contract | null = land
    ? {
        code: land.codeId ?? "——",
        accountingCode: land.financialData?.subCodeId || undefined,
        area: land.meterage ?? 0,
        owner: land.companiesDetailed?.[0]?.companyName ?? "——",
        balance: land.walletBalance ? land.walletBalance : null,
        access: { label: "ندارد", tone: land.limitedAccess ? "danger" : "success" },
        shares: land.financialData?.waterBranches?.length ?? 0,
        debtSince: land.walletBalance && land.walletBalance < 0 ? (land.negativeSince ?? null) : null,
        limitEndsAt: land.limitedAccess?.endDate || null,
        limitReason: land.limitedAccess?.description || undefined,
        ownerNationalId: ownerCompany?.identityCodes?.data?.nationalId,
        ownerEmployees: ownerCompany?.employeesCount,
        branchSize: ownerCompany?.branchSize,
        branchDisplaySize: ownerCompany?.branchDisplaySize,
        branches: (() => {
          const waterBranches = land.financialData?.waterBranches ?? [];
          const volumeByBranchId = new Map(
            waterBranches.map((branch) => [branch._id ?? "", branch.permittedWaterUsage ?? 0]),
          );
          const seen = new Set<string>();
          const branches: { size: string; volume: string; personCount?: number; branchDisplaySize?: string; branchSize?: number }[] = [];
          for (const company of land.companiesDetailed ?? []) {
            if (!company.branchId || seen.has(company.branchId)) continue;
            seen.add(company.branchId);
            const displaySize =
              company.branchDisplaySize ??
              waterBranches.find((branch) => branch._id === company.branchId)?.displaySize ??
              "——";
            const volume = volumeByBranchId.get(company.branchId);
            branches.push({
              size: displaySize,
              branchDisplaySize: displaySize,
              branchSize: company.branchSize,
              volume: `${volume ?? 0} m³`,
              personCount: company.personCount,
            });
          }
          if (branches.length === 0) {
            for (const branch of waterBranches) {
              branches.push({
                size: branch.displaySize ?? "——",
                branchDisplaySize: branch.displaySize ?? "——",
                branchSize: undefined,
                volume: `${branch.permittedWaterUsage ?? 0} m³`,
              });
            }
          }
          return branches;
        })(),
      }
    : null;

  return {
    land,
    landId,
    contract,
    companies: companyRowsOf(land),
    isLoading: landQuery.isPending,
    isError: landQuery.isError,
    error: landQuery.error,
  };
}

/** The ledger rows of one land; a role switch reads them again. */
export function useLedger(landId: string | null, enabled = true) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const isFinancial = useIsFinancialAgent();

  const query = useQuery({
    queryKey: ["industry", "ledger", landId, roleId],
    queryFn: () => fetchLedgerRows(landId as string, isFinancial),
    enabled: Boolean(landId) && enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The wallet payment receipts of one land. */
export function usePayReceipts(landId: string | null, enabled = true) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "pay-receipts", landId, roleId],
    queryFn: () => fetchPayReceipts(landId as string),
    enabled: Boolean(landId) && enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The wastewater alerts of one land, read one page at a time. */
export function useWastewaterAlerts(landId: string | null, enabled = true, control?: PageControl) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const list = useServerList(
    ["industry", "wastewater-alerts", landId, roleId],
    (page) => fetchWastewaterAlertRows(landId as string, page),
    Boolean(landId) && enabled,
  );

  return usePagedTab(list, control);
}

/** The invoices issued for one land, read one page at a time. */
export function useInvoices(
  landId: string | null,
  enabled = true,
  control?: PageControl,
  options: { hasAdjustment?: boolean; sort?: number } = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const isFinancial = useIsFinancialAgent();

  const list = useServerList(
    [
      "industry",
      "invoices",
      landId,
      roleId,
      options.hasAdjustment === undefined ? "all" : String(options.hasAdjustment),
      options.sort ?? 0,
    ],
    (page) => fetchInvoices(landId as string, page, isFinancial, isFinancial ? options : {}),
    Boolean(landId) && enabled,
  );

  return usePagedTab(list, control);
}

/** The water meter readings of one land, read one page at a time. */
export function useWater(
  landId: string | null,
  enabled = true,
  control?: PageControl,
  options: {
    state?: number;
    hasExcessWaterUsage?: boolean;
    meterIsBroken?: boolean;
    meterIsReset?: boolean;
    sort?: number;
  } = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const isFinancial = useIsFinancialAgent();

  const list = useServerList(
    [
      "industry",
      "water",
      landId,
      roleId,
      options.state ?? 0,
      options.hasExcessWaterUsage ? 1 : 0,
      options.meterIsBroken ? 1 : 0,
      options.meterIsReset ? 1 : 0,
      options.sort ?? 0,
    ],
    (page) => fetchWaterRows(landId as string, page, isFinancial, isFinancial ? options : {}),
    Boolean(landId) && enabled,
  );

  return usePagedTab(list, control);
}

/** The waste services of one land, read one page at a time. */
export function useWaste(
  landId: string | null,
  enabled = true,
  control?: PageControl,
  options: { state?: number; sort?: number } = {},
) {
  const roleId = useSessionStore((state) => state.activeRoleId);
  const isFinancial = useIsFinancialAgent();

  const list = useServerList(
    ["industry", "waste", landId, roleId, options.state ?? 0, options.sort ?? 0],
    (page) => fetchWasteRows(landId as string, page, isFinancial, isFinancial ? options : {}),
    Boolean(landId) && enabled,
  );

  return usePagedTab(list, control);
}
