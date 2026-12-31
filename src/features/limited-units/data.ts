export type LimitedUnitRow = {
  id: string;
  company: string;
  economicCode: string;
  amount: number;
  debtDays: number | null;
  limitDescription: string | null;
};

export const LIMITED_UNITS_PAGE_SIZE = 8;
