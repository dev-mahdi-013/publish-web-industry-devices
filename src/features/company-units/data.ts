/** Rows per page of the units table and per batch in the mobile feed. */
export const UNITS_PAGE_SIZE = 8;

export type CompanyUnitField = {
  label: string;
  value: string;
  /** Shows the edit pencil: the land's employees, usage and ownership can be changed. */
  editable?: boolean;
};

/** One card of the units dialog: a single land of the company with its fields. */
export type CompanyUnit = {
  id: number;
  /** Land id in the service: the path of addToLand / removeFromLand. */
  landId: string;
  /** Id of the company's land entry: the path of the land edit route. */
  landItemId: string;
  title: string;
  /** Status pill of the card header. */
  status: string;
  /** Start date as epoch milliseconds, used to keep the cached card order like the server. */
  startDate?: number;
  date: string;
  employeesCount: number | null;
  /** Usage code of the company on this land (1..4). */
  usageCode: number | null;
  isOwner: boolean | null;
  fields: CompanyUnitField[];
};

export type CompanyUnitRow = {
  /** Company id in the industry service. */
  id: string;
  company: string;
  /** Persian and English company names as the service stores them ("" when empty). */
  nameFa: string;
  nameEn: string;
  /** Owner/manager name. */
  owner: string;
  /** Owner/manager phone number. */
  phone: string;
  /** Identity info (real/legal). */
  identity: "حقیقی" | "حقوقی" | "---";
  /** Identity code, shown next to the identity chip. */
  identityNumber: string;
  units: CompanyUnit[];
};
