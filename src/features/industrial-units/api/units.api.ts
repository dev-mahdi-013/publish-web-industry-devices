import { formatJalali } from "@/lib/date";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import type { IndustrialUnit, IndustrialUnitRow } from "../data";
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
  _id?: string;
  landId: string;
  townId?: string;
  landCodeId?: string;
  landMeterage?: number;
  employeesCount?: number;
  isOwner?: boolean;
  startDate?: number;
  endDate?: number;
};

type ApiCompany = {
  _id: string;
  name?: ApiCompanyName;
  /** Company usage; the service sends 1..4. */
  industrialUse?: number;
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

/** `industrialUse` of the company, as the contracts feature maps it. */
const usage = (value?: number) =>
  value === undefined ? EMPTY : (usageLabels[value] ?? String(value));

type ApiCommunicationWays = { postalCode?: string; address?: string; tell?: string };
type ApiTown = { _id?: string; name?: string; communicationWays?: ApiCommunicationWays | null };
type TownList = { data?: ApiTown[] } | ApiTown[];
type TownDetails = { name: string; communicationWays?: ApiCommunicationWays | null };

/** Town ids in the companies response are only ids; the public town list carries their details. */
async function fetchTowns() {
  try {
    const body = await industryHttp<TownList>("/public/readTowns", { envelope: true });
    const towns = Array.isArray(body) ? body : (body?.data ?? []);
    return new Map(
      towns.flatMap((town) =>
        town._id
          ? [
              [
                town._id,
                { name: town.name?.trim() ?? "", communicationWays: town.communicationWays },
              ] as const,
            ]
          : [],
      ),
    );
  } catch {
    // The units list still works without the town details; the fields then show ---.
    return new Map<string, TownDetails>();
  }
}

function unitOf(
  land: ApiLand,
  index: number,
  company: ApiCompany,
  towns: Map<string, TownDetails>,
): IndustrialUnit {
  const town = land.townId ? towns.get(land.townId) : undefined;
  const townContact = town?.communicationWays;
  const companyContact = company.communicationWays;

  return {
    id: index + 1,
    title: companyFaName(company.name),
    // A land whose lease has ended is not active any more.
    status: land.endDate ? unitStatusLabels.inactive : unitStatusLabels.active,
    date: landDate(land),
    fields: [
      {
        label: unitFieldLabels.town,
        value: text(town?.name),
      },
      { label: unitFieldLabels.landCode, value: text(land.landCodeId) },
      { label: unitFieldLabels.meterage, value: meterage(land.landMeterage) },
      { label: unitFieldLabels.employees, value: employees(land.employeesCount) },
      { label: unitFieldLabels.ownership, value: ownership(land.isOwner) },
      { label: unitFieldLabels.usage, value: usage(company.industrialUse) },
      {
        label: unitFieldLabels.phone,
        value: text(companyContact?.tell?.trim() || townContact?.tell),
      },
      {
        label: unitFieldLabels.postalCode,
        value: text(companyContact?.postalCode?.trim() || townContact?.postalCode),
      },
      {
        label: unitFieldLabels.address,
        value: text(companyContact?.address?.trim() || townContact?.address),
      },
    ],
  };
}

function toRow(company: ApiCompany, towns: Map<string, TownDetails>): IndustrialUnitRow {
  const lands = company.lands ?? [];

  return {
    id: company._id,
    company: companyName(company.name),
    owner: text(company.currentCeo?.name),
    phone: text(company.currentCeo?.phone),
    identity:
      company.identityCodes?.type?.toLowerCase() === "legal"
        ? identityLabels.legal
        : company.identityCodes?.type?.toLowerCase() === "real"
          ? identityLabels.real
          : EMPTY,
    identityNumber: text(
      company.identityCodes?.data?.nationalId ?? company.identityCodes?.data?.nationalCode,
    ),
    units: lands.map((land, index) => unitOf(land, index, company, towns)),
  };
}

/**
 * One page of the companies of the town with their lands.
 * The search runs on the server (`searchKeyword` of `/tb/companies/read`).
 */
export async function fetchIndustrialUnits(
  page = 1,
  searchKeyword = "",
): Promise<Paginated<IndustrialUnitRow>> {
  const towns = await fetchTowns();

  return industryPage<ApiCompany, IndustrialUnitRow>(
    "/tb/companies/read",
    { page, searchKeyword: searchKeyword.trim() || undefined },
    (company) => toRow(company, towns),
  );
}

