import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/features/auth/stores/session.store";
import {
  companyRowsOf,
  fetchInvoices,
  fetchLandByCode,
  fetchLedgerRows,
  fetchWasteRows,
  fetchWaterRows,
  fetchWastewaterAlertRows,
} from "../api/contracts.api";
import type { Contract } from "../data";

/** The land behind a contract code, including its id for the tab queries. */
export function useContractDetail(code: string) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const landQuery = useQuery({
    queryKey: ["industry", "land", code, roleId],
    queryFn: () => fetchLandByCode(code),
    enabled: Boolean(code),
  });

  const land = landQuery.data ?? null;
  const landId = land?._id ?? null;

  const ownerCompany = land?.companiesDetailed?.find((company) => company.isOwner) ?? land?.companiesDetailed?.[0];

  const contract: Contract | null = land
    ? {
        code: land.codeId ?? "——",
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

  const query = useQuery({
    queryKey: ["industry", "ledger", landId, roleId],
    queryFn: () => fetchLedgerRows(landId as string),
    enabled: Boolean(landId) && enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The wastewater alerts of one land. */
export function useWastewaterAlerts(landId: string | null, enabled = true) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "wastewater-alerts", landId, roleId],
    queryFn: () => fetchWastewaterAlertRows(landId as string),
    enabled: Boolean(landId) && enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The invoices issued for one land. */
export function useInvoices(landId: string | null, enabled = true) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "invoices", landId, roleId],
    queryFn: () => fetchInvoices(landId as string),
    enabled: Boolean(landId) && enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The water meter readings of one land. */
export function useWater(landId: string | null, enabled = true) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "water", landId, roleId],
    queryFn: () => fetchWaterRows(landId as string),
    enabled: Boolean(landId) && enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}

/** The waste services of one land. */
export function useWaste(landId: string | null, enabled = true) {
  const roleId = useSessionStore((state) => state.activeRoleId);

  const query = useQuery({
    queryKey: ["industry", "waste", landId, roleId],
    queryFn: () => fetchWasteRows(landId as string),
    enabled: Boolean(landId) && enabled,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
  };
}
