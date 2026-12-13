import { formatJalali } from "@/lib/date";
import { fromEpoch, industryPage } from "@/lib/industry-http";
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
  townName?: string;
  landCodeId?: string;
  landMeterage?: number;
  employeesCount?: number;
  /** Some rows carry the usage on the land instead of the company. */
  industrialUse?: number | string;
  /** The land's company list, as the contracts page reads the usage from. */
  companiesDetailed?: { industrialUse?: number | string }[];
  communicationWays?: { postalCode?: string; address?: string; tell?: string } | null;
  isOwner?: boolean;
  startDate?: number;
  endDate?: number;
};

type ApiCompany = {
  _id: string;
  name?: ApiCompanyName;
  /** Company usage; the service sends 1..4. */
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

/** `industrialUse` of the company, as the contracts feature maps it. */
const usage = (value?: number | string) => {
  if (value === undefined || value === null || value === "") return EMPTY;
  const code = Number(value);
  return Number.isFinite(code) ? (usageLabels[code] ?? String(value)) : String(value);
};

function unitOf(land: ApiLand, index: number, company: ApiCompany): IndustrialUnit {
  // The town and contact fields come from the land itself.
  const contact = land.communicationWays;

  return {
    id: index + 1,
    title: companyFaName(company.name),
    // A land whose lease has ended is not active any more.
    status: land.endDate ? unitStatusLabels.inactive : unitStatusLabels.active,
    date: landDate(land),
    fields: [
      {
        label: unitFieldLabels.town,
        value: text(land.townName),
      },
      { label: unitFieldLabels.landCode, value: text(land.landCodeId) },
      { label: unitFieldLabels.meterage, value: meterage(land.landMeterage) },
      { label: unitFieldLabels.employees, value: employees(land.employeesCount) },
      { label: unitFieldLabels.ownership, value: ownership(land.isOwner) },
      {
        label: unitFieldLabels.usage,
        value: usage(
          land.companiesDetailed?.[0]?.industrialUse ??
            land.industrialUse ??
            company.industrialUse,
        ),
      },
      { label: unitFieldLabels.phone, value: text(contact?.tell) },
      { label: unitFieldLabels.postalCode, value: text(contact?.postalCode) },
      { label: unitFieldLabels.address, value: text(contact?.address) },
    ],
  };
}

function toRow(company: ApiCompany): IndustrialUnitRow {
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
    units: lands.map((land, index) => unitOf(land, index, company)),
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
  return industryPage<ApiCompany, IndustrialUnitRow>(
    "/tb/companies/read",
    { page, searchKeyword: searchKeyword.trim() || undefined },
    (company) => toRow(company),
  );
}

