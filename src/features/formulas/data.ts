export type FormulaTabId = "water" | "waste" | "monthly";

export const formulaTabs: readonly { id: FormulaTabId; label: string }[] = [
  { id: "water", label: "آب و فاضلاب" },
  { id: "waste", label: "زباله و نخاله" },
  { id: "monthly", label: "شارژ ماهیانه" },
];

const formulaNames: Record<FormulaTabId, string[]> = {
  water: [
    "فرمول امتیاز ریسک",
    "فرمول آب‌بها",
    "فرمول حق انشعاب",
    "فرمول مصرف مازاد",
    "فرمول هزینه فاضلاب",
    "فرمول جریمه آلودگی",
    "فرمول مالیات",
    "فرمول هزینه نگهداری شبکه",
  ],
  waste: [
    "فرمول هزینه زباله",
    "فرمول هزینه نخاله",
    "فرمول هزینه حمل",
    "فرمول جریمه تخلیه",
    "فرمول هزینه ماهیانه",
    "فرمول هزینه دفن",
    "فرمول امتیاز ریسک",
    "فرمول هزینه تفکیک",
  ],
  monthly: [
    "فرمول شارژ ماهیانه",
    "فرمول اجاره زمین",
    "فرمول حق بهره‌برداری",
    "فرمول هزینه خدمات",
    "فرمول هزینه فضای سبز",
    "فرمول هزینه آسانسور",
    "فرمول شارژ آب",
    "فرمول امتیاز ریسک",
  ],
};

export const FORMULA_PAGE_SIZE = 8;
export const FORMULA_TOTAL_PAGES = 23;

export type FormulaRow = {
  id: string;
  name: string;
  createdAt: string;
};

export function formulaRows(tab: FormulaTabId, page: number): FormulaRow[] {
  const names = formulaNames[tab];
  return Array.from({ length: FORMULA_PAGE_SIZE }, (_, index) => {
    const number = (page - 1) * FORMULA_PAGE_SIZE + index;
    return {
      id: `${tab}-${number + 1}`,
      name: names[number % names.length] ?? "",
      createdAt: "1405/05/12",
    };
  });
}
