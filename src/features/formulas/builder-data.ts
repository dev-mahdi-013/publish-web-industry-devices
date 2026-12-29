import type { FormulaTabId } from "./data";

export type BuilderVariable =
  | { kind: "number"; count: number; name: string; label: string }
  // Read-only: the value comes from the engine. `source` is the formula that must be valid first.
  | { kind: "computed"; name: string; label: string; source?: string }
  | { kind: "toggle"; name: string; label: string; defaultOn?: boolean };

export type BuilderConfig = {
  title: string;
  formulaTitles: [string, string];
  variables: BuilderVariable[];
};

export const operatorRows: string[][] = [
  ["≥", "≤", "=", "≠", "()", ",", "+"],
  ["−", "×", "÷", ">", "<"],
];

export const functionNames = [
  "IF()",
  "AND()",
  "OR()",
  "ROUND()",
  "ABS()",
  "SUM()",
  "AVERAGE()",
];

export const defaultFormulas: Record<FormulaTabId, Record<string, string>> = {
  water: {
    ourSub: "IF(branch_size == 0.5, 600000, IF(branch_size == 1.5 || branch_size == 1.25, 2250000, IF(branch_size == 0.75, 1050000, IF(branch_size == 1.0, 1500000, IF(branch_size == 2.0, 4500000, IF(branch_size == 4.0, 27000000, IF(branch_size == 2.5, 6750000, 600000)))))))",
    waterUsageCost: "IF(water_usage > permitted_water_usage, permitted_water_usage * 180000, water_usage * 180000)",
    excessWaterUsageCost: "excess_water_usage * 1080000",
    netOurSub: "(land_meterage / 3000000) * 240000000",
    humanWaste: "(person_count * 30 * 10) / 1000.0",
    industrialWaste: "ROUND(water_usage / 2.5, 0)",
    humanWasteCost: "(human_waste * 180000)",
    industrialWasteCost: "(industrial_waste * 180000)",
    pollutionFines: "if(warn_count <= 3, warn_count * 0.3 * sewage_sum_month_cost, (0.9 + (warn_count - 3) * 0.6) * sewage_sum_month_cost)",
    tax: "water_sewage_final_cost * 0.10",
  },
  waste: {
    garbageCost: "garbage_count * 2000",
    wasteCost: "waste_count * 200000 / 200",
  },
  monthly: {
    monthlyServiceCost: "land_meterage * 2000",
  },
};

export const builderConfigs: Record<FormulaTabId, BuilderConfig> = {
  water: {
    title: "فرمولاسیون آب و فاضلاب",
    formulaTitles: ["فرمول امتیاز ریسک", "فرمول آب‌بها"],
    variables: [
      { kind: "number", count: 4, name: "water_usage", label: "مصرف آب" },
      { kind: "number", count: 3, name: "permitted_water_usage", label: "حداکثر مصرف مجاز آب" },
      { kind: "number", count: 2, name: "branch_size", label: "سایز انشعاب" },
      { kind: "number", count: 5, name: "person_count", label: "تعداد پرسنل" },
      { kind: "number", count: 3, name: "land_meterage", label: "متراژ زمین" },
      { kind: "number", count: 2, name: "warn_count", label: "تعداد اخطار" },
      { kind: "computed", name: "excess_water_usage", label: "مصرف مازاد آب" },
      { kind: "computed", name: "net_our_sub", label: "آبونمان نگهداری شبکه", source: "netOurSub" },
      { kind: "computed", name: "human_waste", label: "تولید پساب انسانی", source: "humanWaste" },
      { kind: "computed", name: "industrial_waste", label: "تولید پساب صنعتی", source: "industrialWaste" },
      { kind: "computed", name: "human_waste_cost", label: "هزینه دفع پساب انسانی", source: "humanWasteCost" },
      { kind: "computed", name: "industrial_waste_cost", label: "هزینه دفع پساب صنعتی", source: "industrialWasteCost" },
      { kind: "computed", name: "sewage_sum_month_cost", label: "جمع هزینه فاضلاب", source: "industrialWasteCost" },
      { kind: "computed", name: "pollution_fines", label: "جریمه آلایندگی", source: "pollutionFines" },
      { kind: "computed", name: "water_sewage_final_cost", label: "مبلغ نهایی آب و فاضلاب", source: "pollutionFines" },
    ],
  },
  waste: {
    title: "فرمولاسیون زباله و نخاله",
    formulaTitles: ["فرمول امتیاز ریسک", "فرمول هزینه زباله"],
    variables: [
      { kind: "number", count: 6, name: "garbage_count", label: "تعداد سطل زباله" },
      { kind: "number", count: 3, name: "waste_count", label: "تعداد نخاله" },
    ],
  },
  monthly: {
    title: "فرمولاسیون شارژ ماهیانه",
    formulaTitles: ["فرمول امتیاز ریسک", "فرمول شارژ ماهیانه"],
    variables: [
      { kind: "number", count: 3, name: "land_meterage", label: "متراژ زمین" },
      { kind: "toggle", name: "land_is_factory", label: "کاربری کارخانه" },
      { kind: "toggle", name: "land_is_warehouse", label: "کاربری انبار", defaultOn: true },
      { kind: "toggle", name: "land_is_workshop", label: "کاربری کارگاه" },
      { kind: "toggle", name: "land_is_service", label: "کاربری خدماتی", defaultOn: true },
    ],
  },
};
