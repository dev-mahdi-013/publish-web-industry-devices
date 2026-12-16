import type { QueryClient } from "@tanstack/react-query";
import type { Paginated } from "@/shared/types/api";
import {
  companyRowFromPayload,
  type CompanyEditInput,
  type LandLinkInput,
} from "../api/units.api";
import {
  EMPTY_VALUE,
  identityLabels,
  ownershipLabels,
  unitFieldLabels,
  unitStatusLabels,
  unitSuffixes,
  usageLabels,
} from "../constants";
import type { CompanyUnit, CompanyUnitRow } from "../data";

type CompanyPages = { pages?: Paginated<CompanyUnitRow>[]; items?: CompanyUnitRow[]; total?: number };

/** Replaces the company row in every cached list and search result. Returns false when it was not there. */
function patchCompanyRow(queryClient: QueryClient, row: CompanyUnitRow) {
  let found = false;

  queryClient.setQueriesData<unknown>({ queryKey: ["industry", "company-units"] }, (old: unknown) => {
    if (!old || typeof old !== "object") return old;
    const data = old as CompanyPages;

    if (Array.isArray(data.pages)) {
      return {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.map((item) => {
            if (item.id !== row.id) return item;
            found = true;
            return row;
          }),
        })),
      };
    }

    if (Array.isArray(data.items)) {
      return {
        ...data,
        items: data.items.map((item) => {
          if (item.id !== row.id) return item;
          found = true;
          return row;
        }),
      };
    }

    return old;
  });

  return found;
}

/** Finds one company row in the cached lists. */
export function findCompanyRow(queryClient: QueryClient, companyId: string): CompanyUnitRow | null {
  for (const [, data] of queryClient.getQueriesData<unknown>({ queryKey: ["industry", "company-units"] })) {
    if (!data || typeof data !== "object") continue;
    const cached = data as CompanyPages;
    const rows = Array.isArray(cached.pages)
      ? cached.pages.flatMap((page) => page.items)
      : (cached.items ?? []);
    const row = rows.find((item) => item.id === companyId);
    if (row) return row;
  }
  return null;
}

/** Adds the new land card to the cached company row. Returns false when the company was not cached. */
function sortUnits(units: CompanyUnit[]): CompanyUnit[] {
  return units
    .map((item, index) => ({ item, index }))
    .sort((left, right) => {
      const leftInactive = left.item.status === unitStatusLabels.inactive;
      const rightInactive = right.item.status === unitStatusLabels.inactive;
      if (leftInactive !== rightInactive) return leftInactive ? 1 : -1;
      const leftDate = left.item.startDate ?? 0;
      const rightDate = right.item.startDate ?? 0;
      if (leftDate !== rightDate) return leftDate - rightDate;
      return left.index - right.index;
    })
    .map(({ item }, index) => ({ ...item, id: index + 1 }));
}

export function applyAddedUnit(queryClient: QueryClient, companyId: string, unit: CompanyUnit) {
  const row = findCompanyRow(queryClient, companyId);
  if (!row) return false;
  // Replace an existing card of the same land instead of adding a duplicate.
  const exists = row.units.some((item) => item.landId === unit.landId);
  const units = sortUnits(
    exists ? row.units.map((item) => (item.landId === unit.landId ? unit : item)) : [...row.units, unit],
  );
  return patchCompanyRow(queryClient, { ...row, units });
}

/** Removes one company row from every cached list (used when it has no active lands left). */
function removeCompanyRow(queryClient: QueryClient, companyId: string) {
  let found = false;
  queryClient.setQueriesData<unknown>({ queryKey: ["industry", "company-units"] }, (old: unknown) => {
    if (!old || typeof old !== "object") return old;
    const data = old as CompanyPages;

    if (Array.isArray(data.pages)) {
      let removedPage: number | null = null;
      const pages = data.pages.map((page) => {
        const before = page.items.length;
        const items = page.items.filter((item) => item.id !== companyId);
        if (items.length !== before) {
          found = true;
          removedPage = page.page;
        }
        return { ...page, items };
      });
      if (!found) return { ...data, pages };
      const targetPage = removedPage ?? data.pages[0]?.page ?? 1;
      return {
        ...data,
        pages: pages.map((page) =>
          page.page === targetPage
            ? { ...page, total: Math.max(0, (page.total ?? 0) - 1) }
            : page,
        ),
      };
    }

    if (Array.isArray(data.items)) {
      const before = data.items.length;
      const items = data.items.filter((item) => item.id !== companyId);
      if (items.length === before) return { ...data, items };
      found = true;
      return {
        ...data,
        items,
        total: typeof data.total === "number" ? Math.max(0, data.total - 1) : data.total,
      };
    }

    return old;
  });
  return found;
}

/** Marks the removed land as inactive in the cached company row. Returns false when the company was not cached. */
export function applyRemovedUnit(queryClient: QueryClient, companyId: string, landId: string) {
  const row = findCompanyRow(queryClient, companyId);
  if (!row) return false;
  const units = sortUnits(
    row.units.map((item) =>
      item.landId === landId ? { ...item, status: unitStatusLabels.inactive } : item,
    ),
  );
  // When every land of the company is now inactive, drop the company from the list.
  if (units.every((item) => item.status === unitStatusLabels.inactive)) {
    return removeCompanyRow(queryClient, companyId);
  }
  return patchCompanyRow(queryClient, { ...row, units });
}

/** Puts a newly created company row at the top of the cached first page. */
function insertCompanyRow(queryClient: QueryClient, row: CompanyUnitRow) {
  queryClient.setQueriesData<unknown>({ queryKey: ["industry", "company-units"] }, (old: unknown) => {
    if (!old || typeof old !== "object") return old;
    const data = old as CompanyPages;
    if (!Array.isArray(data.pages)) return old;
    return {
      ...data,
      pages: data.pages.map((page) =>
        page.page === 1
          ? { ...page, items: [row, ...page.items], total: page.total + 1 }
          : page,
      ),
    };
  });
}

/** Applies the sent company edit values to the cached row, with no new request. */
export function applyCompanyEdit(
  queryClient: QueryClient,
  companyId: string,
  input: CompanyEditInput,
) {
  const row = findCompanyRow(queryClient, companyId);
  if (!row) return false;
  const faName = input.faName.trim();
  const enName = input.enName.trim();
  return patchCompanyRow(queryClient, {
    ...row,
    company: faName || enName || EMPTY_VALUE,
    nameFa: faName,
    nameEn: enName,
    identity: input.identity === "Legal" ? identityLabels.legal : identityLabels.real,
    identityNumber: input.identityNumber.trim() || EMPTY_VALUE,
  });
}

/** Applies the sent land edit values to the cached land card, with no new request. */
export function applyLandEdit(
  queryClient: QueryClient,
  companyId: string,
  landItemId: string,
  input: LandLinkInput,
) {
  const row = findCompanyRow(queryClient, companyId);
  if (!row) return false;
  const unit = row.units.find((item) => item.landItemId === landItemId);
  if (!unit) return false;

  const updated: CompanyUnit = {
    ...unit,
    employeesCount: input.employeesCount,
    usageCode: input.industrialUse,
    isOwner: input.isOwner,
    fields: unit.fields.map((field) => {
      if (field.label === unitFieldLabels.employees) {
        return { ...field, value: `${input.employeesCount} ${unitSuffixes.employees}` };
      }
      if (field.label === unitFieldLabels.usage) {
        return {
          ...field,
          value: usageLabels[input.industrialUse] ?? String(input.industrialUse),
        };
      }
      if (field.label === unitFieldLabels.ownership) {
        return {
          ...field,
          value: input.isOwner ? ownershipLabels.owner : ownershipLabels.tenant,
        };
      }
      return field;
    }),
  };

  return patchCompanyRow(queryClient, {
    ...row,
    units: row.units.map((item) => (item.landItemId === landItemId ? updated : item)),
  });
}

/**
 * Applies the company carried by an edit/add response to the cache. When the response does not
 * carry the full company, the list is read again as a fallback.
 */
export async function applyCompanyResponse(
  queryClient: QueryClient,
  payload: unknown,
  options: { insertIfMissing?: boolean } = {},
) {
  const row = companyRowFromPayload(payload);
  if (row) {
    if (patchCompanyRow(queryClient, row)) return;
    if (options.insertIfMissing) {
      insertCompanyRow(queryClient, row);
      return;
    }
  }
  await queryClient.invalidateQueries({ queryKey: ["industry", "company-units"] });
}
