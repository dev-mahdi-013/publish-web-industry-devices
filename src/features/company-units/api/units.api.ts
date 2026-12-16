import { formatJalali } from "@/lib/date";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import type { CompanyUnit, CompanyUnitRow } from "../data";
import {
  EMPTY_VALUE,
  identityLabels,
  ownershipLabels,
  unitFieldLabels,
  unitStatusLabels,
  unitSuffixes,
  usageLabels,
} from "../constants";

/** `name` is an object in the companies list and plain text in the old rows. */
type ApiCompanyName = { fa?: string; en?: string } | string;

type ApiIdentityCodes = {
  /** The docs send `Legal` for legal entities and `Real` for real persons. */
  type?: "Legal" | "Real" | "Natural" | string;
  data?: { nationalId?: string; nationalCode?: string };
};

type ApiLand = {
  /** Id of this land entry in the company. */
  _id?: string;
  landId: string;
  townId?: string;
  townName?: string;
  province?: number;
  landCodeId?: string;
  landMeterage?: number;
  employeesCount?: number;
  /** The usage of the company on this land (1..4). */
  industrialUse?: number | string;
  companiesDetailed?: { industrialUse?: number | string }[];
  communicationWays?: { postalCode?: string; address?: string; tell?: string } | null;
  isOwner?: boolean;
  startDate?: number;
  endDate?: number;
};

type ApiCompany = {
  _id: string;
  name?: ApiCompanyName;
  industrialUse?: number | string;
  identityCodes?: ApiIdentityCodes;
  currentCeo?: { name?: string; phone?: string } | null;
  communicationWays?: { postalCode?: string; address?: string; tell?: string } | null;
  lands?: ApiLand[];
};

const EMPTY = EMPTY_VALUE;

const text = (value?: string | number | null) => {
  const normalized = typeof value === "string" ? value.trim() : value;
  return normalized === undefined || normalized === null || normalized === ""
    ? EMPTY
    : String(normalized);
};

function companyName(name: ApiCompanyName | undefined) {
  if (typeof name === "string") return text(name);
  return name?.fa?.trim() || name?.en?.trim() || EMPTY;
}

/** The modal card title is the Persian company name only. */
function companyFaName(name: ApiCompanyName | undefined) {
  if (typeof name === "string") return text(name);
  return text(name?.fa);
}

const landDate = (land: ApiLand) => {
  const date = fromEpoch(land.startDate);
  return date ? formatJalali(date) : EMPTY;
};

const meterage = (value?: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? `${value.toLocaleString("en-US")} ${unitSuffixes.meterage}`
    : EMPTY;

const employees = (value?: number) =>
  typeof value === "number" ? `${value} ${unitSuffixes.employees}` : EMPTY;

const ownership = (isOwner?: boolean) =>
  isOwner === undefined ? EMPTY : isOwner ? ownershipLabels.owner : ownershipLabels.tenant;

/** `industrialUse` as a usage code, or null when the service did not send one. */
const usageCodeOf = (value?: number | string) => {
  if (value === undefined || value === null || value === "") return null;
  const code = Number(value);
  return Number.isFinite(code) ? code : null;
};

/** `industrialUse` of the company, as the contracts feature maps it. */
const usage = (value?: number | string) => {
  if (value === undefined || value === null || value === "") return EMPTY;
  const code = Number(value);
  return Number.isFinite(code) ? (usageLabels[code] ?? String(value)) : String(value);
};

function unitOf(
  land: ApiLand,
  index: number,
  company: ApiCompany,
): CompanyUnit {
  // The contact fields come from the land when the service sends them.
  const contact = land.communicationWays;
  const usageSource = land.companiesDetailed?.[0]?.industrialUse ?? land.industrialUse ?? company.industrialUse;

  return {
    id: index + 1,
    landId: land.landId,
    landItemId: land._id ?? land.landId,
    title: companyFaName(company.name),
    // A land whose lease has ended is not active any more.
    status: land.endDate ? unitStatusLabels.inactive : unitStatusLabels.active,
    startDate: typeof land.startDate === "number" ? land.startDate : 0,
    date: landDate(land),
    employeesCount: typeof land.employeesCount === "number" ? land.employeesCount : null,
    usageCode: usageCodeOf(usageSource),
    isOwner: typeof land.isOwner === "boolean" ? land.isOwner : null,
    fields: [
      // The companies list sends the town id only, so the name comes from the towns list.
      {
        label: unitFieldLabels.town,
        value: text(land.townName),
      },
      { label: unitFieldLabels.landCode, value: text(land.landCodeId) },
      { label: unitFieldLabels.meterage, value: meterage(land.landMeterage) },
      { label: unitFieldLabels.employees, value: employees(land.employeesCount), editable: true },
      { label: unitFieldLabels.ownership, value: ownership(land.isOwner), editable: true },
      { label: unitFieldLabels.usage, value: usage(usageSource), editable: true },
      { label: unitFieldLabels.phone, value: text(contact?.tell) },
      { label: unitFieldLabels.postalCode, value: text(contact?.postalCode) },
      { label: unitFieldLabels.address, value: text(contact?.address) },
    ],
  };
}

const rawName = (value: string | undefined) => (value ?? "").trim();

function toRow(company: ApiCompany): CompanyUnitRow {
  const lands = [...(company.lands ?? [])].sort((a, b) => {
    const aInactive = !!a.endDate;
    const bInactive = !!b.endDate;
    if (aInactive !== bInactive) return aInactive ? 1 : -1;
    return (a.startDate ?? 0) - (b.startDate ?? 0);
  });
  const type = company.identityCodes?.type?.toLowerCase();
  const name = company.name;

  return {
    id: company._id,
    company: companyName(name),
    nameFa: typeof name === "string" ? rawName(name) : rawName(name?.fa),
    nameEn: typeof name === "string" ? "" : rawName(name?.en),
    owner: text(company.currentCeo?.name),
    phone: text(company.currentCeo?.phone),
    identity:
      type === "legal"
        ? identityLabels.legal
        : type === "real" || type === "natural"
          ? identityLabels.real
          : EMPTY,
    identityNumber: text(
      company.identityCodes?.data?.nationalId ?? company.identityCodes?.data?.nationalCode,
    ),
    units: lands.map((land, index) => unitOf(land, index, company)),
  };
}

/**
 * One page of the companies of the town with their lands:
 * `GET /cr/companies/readCompanies?page=`. The search keyword is sent as `searchKeyword`.
 */
export async function fetchCompanyUnits(
  page = 1,
  searchKeyword = "",
): Promise<Paginated<CompanyUnitRow>> {
  return industryPage<ApiCompany, CompanyUnitRow>(
    "/cr/companies/readCompanies",
    { page, searchKeyword: searchKeyword.trim() || undefined },
    (company) => toRow(company),
  );
}

/**
 * Reads the company row from an edit/add response, so the list needs no new `readCompanies`
 * request. Returns null when the response does not carry a full company.
 */
export function companyRowFromPayload(payload: unknown): CompanyUnitRow | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const candidates = [record.company, record.data, payload];
  const found = candidates.find(
    (item): item is ApiCompany =>
      !!item &&
      typeof item === "object" &&
      typeof (item as ApiCompany)._id === "string" &&
      ("name" in item || "lands" in item || "identityCodes" in item),
  );
  if (!found) return null;
  return toRow(found);
}

/**
 * Builds the new land card from an `addToLand` response. The response carries the linked land
 * (with its town), so the list needs no new `readCompanies` request.
 */
export function addedUnitFromPayload(
  payload: unknown,
  row: CompanyUnitRow,
  input: LandLinkInput,
  landId: string,
): CompanyUnit | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const candidate = (record.land ?? record.data ?? payload) as Record<string, unknown>;
  if (!candidate || typeof candidate !== "object") return null;

  const town = candidate.town as Record<string, unknown> | string | undefined;
  const townName =
    typeof candidate.townName === "string"
      ? candidate.townName
      : typeof town === "string"
        ? town
        : typeof town?.name === "string"
          ? town.name
          : typeof town?.fa === "string"
            ? town.fa
            : undefined;

  const land: ApiLand = {
    _id: typeof candidate._id === "string" ? candidate._id : undefined,
    landId: typeof candidate.landId === "string" ? candidate.landId : landId,
    townId: typeof candidate.townId === "string" ? candidate.townId : undefined,
    townName: townName,
    landCodeId:
      typeof candidate.landCodeId === "string"
        ? candidate.landCodeId
        : typeof candidate.codeId === "string"
          ? candidate.codeId
          : undefined,
    landMeterage:
      typeof candidate.landMeterage === "number"
        ? candidate.landMeterage
        : typeof candidate.meterage === "number"
          ? candidate.meterage
          : undefined,
    employeesCount: input.employeesCount,
    industrialUse: input.industrialUse,
    isOwner: input.isOwner,
    startDate: typeof candidate.startDate === "number" ? candidate.startDate : Date.now(),
    endDate: typeof candidate.endDate === "number" ? candidate.endDate : undefined,
    communicationWays: candidate.communicationWays as ApiLand["communicationWays"],
  };
  const company: ApiCompany = {
    _id: row.id,
    name: { fa: row.nameFa, en: row.nameEn },
    industrialUse: input.industrialUse,
  };
  return unitOf(land, row.units.length, company);
}

export type FoundLand = {
  /** Land id used by addToLand / removeFromLand. */
  landId: string;
  codeId: string;
  meterage: number | null;
};

/** `GET /cr/companies/findLand/{landCodeId}`: the land of the town that has this code. */
export async function findLandByCode(landCode: string): Promise<FoundLand> {
  const land = await industryHttp<{ _id: string; codeId?: string; meterage?: number }>(
    `/cr/companies/findLand/${encodeURIComponent(landCode)}`,
  );
  return {
    landId: land._id,
    codeId: land.codeId ?? landCode,
    meterage: typeof land.meterage === "number" ? land.meterage : null,
  };
}

export type LandLinkInput = {
  employeesCount: number;
  /** Usage code of the company: 1..4 (see `usageLabels`). */
  industrialUse: number;
  isOwner: boolean;
};

/** `POST /cr/companies/{companyId}/{landId}/addToLand`. */
export function addLandToCompany(companyId: string, landId: string, input: LandLinkInput) {
  return industryHttp(`/cr/companies/${companyId}/${landId}/addToLand`, {
    method: "POST",
    body: input,
  });
}

/** `POST /cr/companies/{companyId}/{landId}/removeFromLand`. */
export function removeLandFromCompany(companyId: string, landId: string) {
  return industryHttp(`/cr/companies/${companyId}/${landId}/removeFromLand`, {
    method: "POST",
  });
}

export type CompanyEditInput = {
  faName: string;
  enName: string;
  /** The docs send `Real` for real persons and `Legal` for legal entities. */
  identity: "Real" | "Legal";
  identityNumber: string;
};

/** `POST /cr/companies/{companyId}/edit` with the names and the identity code. */
export function updateCompany(companyId: string, input: CompanyEditInput) {
  // The service expects `nationalId` for both real persons and legal entities.
  const data = { nationalId: input.identityNumber };

  return industryHttp(`/cr/companies/${companyId}/edit`, {
    method: "POST",
    body: {
      faName: input.faName,
      enName: input.enName,
      identityCodes: { type: input.identity, data },
    },
  });
}

export type CreateCompanyInput = {
  faName: string;
  identity: "Real" | "Legal";
  identityNumber: string;
  /** Land linked to the new company in the same request. */
  landId: string;
  employeesCount: number;
  industrialUse: number;
  isOwner: boolean;
};

/** `POST /cr/companies/createCompany`: creates the company and links the land to it. */
export async function createCompany(
  input: CreateCompanyInput,
  idempotencyKey = crypto.randomUUID(),
) {
  // The service expects `nationalId` for both real persons and legal entities.
  const data = { nationalId: input.identityNumber };

  return industryHttp("/cr/companies/createCompany", {
    method: "POST",
    body: {
      name: input.faName,
      landId: input.landId,
      identityCodes: { type: input.identity, data },
      employeesCount: input.employeesCount,
      industrialUse: input.industrialUse,
      isOwner: input.isOwner,
    },
    headers: { "Idempotency-Key": idempotencyKey },
  });
}

/** `POST /cr/companies/{companyId}/{landItemId}/edit` with the employees, usage and ownership. */
export function updateCompanyLand(companyId: string, landItemId: string, input: LandLinkInput) {
  return industryHttp(`/cr/companies/${companyId}/${landItemId}/edit`, {
    method: "POST",
    body: input,
  });
}
