/** Rows per page of the units table and per batch in the mobile feed. */
export const UNITS_PAGE_SIZE = 8;

export type IndustrialUnitField = {
  label: string;
  value: string;
};

/** One card of the units dialog: a single land of the company with its fields. */
export type IndustrialUnit = {
  id: number;
  title: string;
  /** Status pill of the card header. */
  status: string;
  date: string;
  fields: IndustrialUnitField[];
};

export type IndustrialUnitRow = {
  /** Company id in the industry service. */
  id: string;
  company: string;
  /** Owner/manager name. */
  owner: string;
  /** Owner/manager phone number. */
  phone: string;
  /** Identity info (real/legal). */
  identity: "حقیقی" | "حقوقی" | "---";
  /** Identity code, shown next to the identity chip. */
  identityNumber: string;
  units: IndustrialUnit[];
};
