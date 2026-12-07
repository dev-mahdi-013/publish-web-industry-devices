import { formatJalali } from "@/lib/date";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import type { IndustrialUnit, IndustrialUnitRow } from "../data";

/** `name` is an object in the companies list and plain text in the old rows. */
type ApiCompanyName = { fa?: string; en?: string } | string;

type ApiIdentityCodes = {
  /** The docs send `Legal` for حقوقی and `Real` for حقیقی. */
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
  identityCodes?: ApiIdentityCodes;
  currentCeo?: { name?: string; phone?: string } | null;
  communicationWays?: { postalCode?: string; address?: string; tell?: string } | null;
  lands?: ApiLand[];
};

/** The design shows this for every field that has no value in the API. */
const EMPTY = "---";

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
    ? `${value.toLocaleString("en-US")} مترمربع`
    : EMPTY;

const employees = (value?: number) =>
  typeof value === "number" ? `${value} نفر` : EMPTY;

const ownership = (isOwner?: boolean) =>
  isOwner === undefined ? EMPTY : isOwner ? "مالک" : "مستاجر";

type ApiTown = { _id?: string; name?: string };
type TownList = { data?: ApiTown[] } | ApiTown[];

/** Town ids in the companies response are only ids; the public town list carries their names. */
async function fetchTownNames() {
  try {
    const body = await industryHttp<TownList>("/public/readTowns", { envelope: true });
    const towns = Array.isArray(body) ? body : (body?.data ?? []);
    return new Map(
      towns.flatMap((town) =>
        town._id && town.name?.trim() ? [[town._id, town.name.trim()] as const] : [],
      ),
    );
  } catch {
    // The units list still works without the town names; the field then shows ---.
    return new Map<string, string>();
  }
}

function unitOf(
  land: ApiLand,
  index: number,
  company: ApiCompany,
  townNames: Map<string, string>,
): IndustrialUnit {
  return {
    id: index + 1,
    title: companyFaName(company.name),
    // A land whose lease has ended is not active any more.
    status: land.endDate ? "غیرفعال" : "فعال",
    date: landDate(land),
    fields: [
      {
        label: "شهرک صنعتی",
        value: land.townId ? (townNames.get(land.townId) ?? EMPTY) : EMPTY,
      },
      { label: "کد تفصیلی", value: text(land.landCodeId) },
      { label: "متراژ", value: meterage(land.landMeterage) },
      { label: "تعداد کارکنان", value: employees(land.employeesCount) },
      { label: "نوع مالکیت", value: ownership(land.isOwner) },
      { label: "تلفن", value: text(company.communicationWays?.tell ?? company.currentCeo?.phone) },
      { label: "کد پستی", value: text(company.communicationWays?.postalCode) },
      { label: "آدرس", value: text(company.communicationWays?.address) },
    ],
  };
}

function toRow(company: ApiCompany, townNames: Map<string, string>): IndustrialUnitRow {
  const lands = company.lands ?? [];

  return {
    id: company._id,
    company: companyName(company.name),
    owner: text(company.currentCeo?.name),
    phone: text(company.currentCeo?.phone),
    identity:
      company.identityCodes?.type?.toLowerCase() === "legal"
        ? "حقوقی"
        : company.identityCodes?.type?.toLowerCase() === "real"
          ? "حقیقی"
          : EMPTY,
    identityNumber: text(
      company.identityCodes?.data?.nationalId ?? company.identityCodes?.data?.nationalCode,
    ),
    units: lands.map((land, index) => unitOf(land, index, company, townNames)),
  };
}

/**
 * Every company of the town with its lands, read page by page.
 * The search runs on the server (`searchKeyword` of `/tb/companies/read`).
 */
export async function fetchIndustrialUnits(searchKeyword = ""): Promise<IndustrialUnitRow[]> {
  const rows: IndustrialUnitRow[] = [];
  const townNames = await fetchTownNames();

  // `meta.total_pages` in the docs is authoritative; keep reading until the last page.
  for (let page = 1; ; page += 1) {
    const result = await industryPage<ApiCompany, IndustrialUnitRow>(
      "/tb/companies/read",
      { page, searchKeyword: searchKeyword.trim() || undefined },
      (company) => toRow(company, townNames),
    );
    rows.push(...result.items);
    if (page >= result.totalPages) break;
  }

  return rows;
}

