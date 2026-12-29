import {
  GarbageWasteFormula,
  MonthlyServiceFormula,
  WaterSewageFormula,
  loadHhisWasm,
} from "@/shared/vendor/hhis_wasm_utils";
import type { FormulaTabId } from "./data";

export type FormulaCheck = {
  valid?: true;
  result?: number;
  error?: string;
};

export type FormulaOutput = { label: string; value: number };

const waterFields = [
  "ourSub",
  "waterUsageCost",
  "excessWaterUsageCost",
  "netOurSub",
  "humanWaste",
  "industrialWaste",
  "humanWasteCost",
  "industrialWasteCost",
  "pollutionFines",
  "tax",
] as const;

type WaterField = (typeof waterFields)[number];

let engine: Promise<void> | null = null;

export function loadFormulaEvaluator(): Promise<void> {
  engine ??= loadHhisWasm();
  return engine;
}

const num = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) ? value : 0;

const count = (value: number | undefined) =>
  Math.max(0, Math.round(num(value)));

const bigCount = (value: number | undefined) => BigInt(count(value));

function safeFree(resource: { free(): void } | null | undefined) {
  try {
    resource?.free();
  } catch {
    return;
  }
}

function errorMessage(error: unknown) {
  const text = error instanceof Error ? error.message : String(error);
  if (text.includes("RuntimeError") || text.includes("recursive use")) {
    return "فرمول باید یک مقدار عددی برگرداند";
  }
  if (text.includes("Invalid formula structure")) {
    return "ساختار فرمول نامعتبر است؛ شاید یک عملگر اشتباه قرار گرفته باشد";
  }
  const wrongArgs = text.match(/WrongOperatorArgumentAmount \{ expected: (\d+), actual: (\d+) \}/);
  if (wrongArgs) {
    return `تعداد ورودی‌های عملگر درست نیست (${wrongArgs[2]} به جای ${wrongArgs[1]})`;
  }
  if (text.includes("ExpectedFixedLengthTuple")) {
    return "تعداد ورودی‌های تابع درست نیست";
  }
  const unknown = text.match(/Unknown variable: (.+)/);
  if (unknown) return `متغیر ناشناخته: ${unknown[1]}`;
  if (text.includes("Expected a number")) {
    return "فرمول باید یک مقدار عددی برگرداند";
  }
  return text
    .replace(/^[a-z_]+_formula\s*-\s*/i, "")
    .replace(/^Error:\s*/i, "");
}

function checkWaste(
  field: string,
  source: string,
  values: Record<string, number>,
): FormulaCheck {
  const formula = new GarbageWasteFormula(
    count(values.garbage_count),
    count(values.waste_count),
  );
  try {
    const result =
      field === "garbageCost"
        ? formula.run_garbage_cost_formula(source)
        : formula.run_waste_cost_formula(source);
    return { valid: true, result: Number(result) };
  } finally {
    safeFree(formula);
  }
}

function checkMonthly(
  source: string,
  values: Record<string, number>,
): FormulaCheck {
  const formula = new MonthlyServiceFormula(
    num(values.land_meterage),
    Boolean(values.land_is_factory),
    Boolean(values.land_is_warehouse),
    Boolean(values.land_is_workshop),
    Boolean(values.land_is_service),
  );
  try {
    const result = formula.run_monthly_service_cost_formula(source);
    return { valid: true, result: Number(result) };
  } finally {
    safeFree(formula);
  }
}

export type WaterCheck = FormulaCheck & { outputs?: FormulaOutput[] };

export type WaterEvaluation = {
  checks: Partial<Record<WaterField, WaterCheck>>;
  /** Engine-computed variables. A name is present only once its formula is valid. */
  derived: Record<string, number>;
};

// Formulas run in order: each one depends on the one before, so the chain stops at the first
// formula that is empty or invalid.
export function evaluateWater(
  formulas: Record<string, string>,
  values: Record<string, number>,
): WaterEvaluation {
  const checks: WaterEvaluation["checks"] = {};
  const derived: Record<string, number> = {};
  let formula: WaterSewageFormula;
  try {
    formula = new WaterSewageFormula(
      bigCount(values.water_usage),
      bigCount(values.permitted_water_usage),
      num(values.branch_size),
      num(values.person_count),
      num(values.land_meterage),
      num(values.warn_count),
    );
  } catch (error) {
    checks.ourSub = { error: errorMessage(error) };
    return { checks, derived };
  }

  let ourSub = 0n;
  let waterUsageCost = 0n;
  let excessWaterUsageCost = 0n;
  let netOurSub = 0n;
  let humanWaste = 0;
  let industrialWaste = 0n;
  let humanWasteCost = 0n;
  let industrialWasteCost = 0n;
  let waterSewageFinalCost = 0n;

  const output = (label: string, value: bigint | number): FormulaOutput => ({
    label,
    value: Number(value),
  });

  const run = (key: WaterField, text: string): FormulaOutput[] => {
    switch (key) {
      case "ourSub":
        ourSub = formula.run_our_sub_formula(text);
        return [output("آبونمان", ourSub)];
      case "waterUsageCost":
        waterUsageCost = formula.run_water_usage_cost_formula(text, ourSub);
        return [output("هزینه مصرف آب", waterUsageCost)];
      case "excessWaterUsageCost": {
        const res = formula.run_excess_water_usage_cost_formula(text, waterUsageCost);
        excessWaterUsageCost = res.excess_water_usage_cost;
        const sum = res.water_usage_sum_cost;
        safeFree(res);
        return [
          output("هزینه مازاد مصرف آب", excessWaterUsageCost),
          output("جمع هزینه مصرف آب", sum),
        ];
      }
      case "netOurSub":
        netOurSub = formula.run_net_our_sub_formula(text, excessWaterUsageCost);
        derived.net_our_sub = Number(netOurSub);
        return [output("آبونمان نگهداری شبکه", netOurSub)];
      case "humanWaste":
        humanWaste = formula.run_human_waste_formula(text, netOurSub);
        derived.human_waste = humanWaste;
        return [output("تولید پساب انسانی", humanWaste)];
      case "industrialWaste":
        industrialWaste = formula.run_industrial_waste_formula(text, humanWaste);
        derived.industrial_waste = Number(industrialWaste);
        return [output("تولید پساب صنعتی", industrialWaste)];
      case "humanWasteCost":
        humanWasteCost = formula.run_human_waste_cost_formula(text, industrialWaste);
        derived.human_waste_cost = Number(humanWasteCost);
        return [output("هزینه پساب انسانی", humanWasteCost)];
      case "industrialWasteCost": {
        const res = formula.run_industrial_waste_cost_formula(text, humanWasteCost);
        industrialWasteCost = res.industrial_waste_cost;
        const sum = res.sewage_sum_month_cost;
        safeFree(res);
        derived.industrial_waste_cost = Number(industrialWasteCost);
        derived.sewage_sum_month_cost = Number(sum);
        return [
          output("هزینه پساب صنعتی", industrialWasteCost),
          output("جمع هزینه فاضلاب", sum),
        ];
      }
      case "pollutionFines": {
        const res = formula.run_pollution_fines_formula(text, industrialWasteCost);
        const fines = res.pollution_fines;
        const sewageFinalCost = res.sewage_final_cost;
        waterSewageFinalCost = res.water_sewage_final_cost;
        safeFree(res);
        derived.pollution_fines = Number(fines);
        derived.water_sewage_final_cost = Number(waterSewageFinalCost);
        return [
          output("جریمه آلایندگی", fines),
          output("هزینه نهایی فاضلاب", sewageFinalCost),
          output("جمع هزینه آب و فاضلاب", waterSewageFinalCost),
        ];
      }
      case "tax":
        return [output("مالیات و ارزش افزوده", formula.run_tax_formula(text, waterSewageFinalCost))];
    }
  };

  try {
    derived.excess_water_usage = Number(formula.get_excess_water_usage());
    for (const key of waterFields) {
      const text = formulas[key]?.trim();
      if (!text) break;
      try {
        checks[key] = { valid: true, outputs: run(key, text) };
      } catch (error) {
        checks[key] = { error: errorMessage(error) };
        break;
      }
    }
    return { checks, derived };
  } finally {
    safeFree(formula);
  }
}

export function checkFormula(
  type: Exclude<FormulaTabId, "water">,
  field: string,
  source: string,
  values: Record<string, number>,
): FormulaCheck {
  if (!source.trim()) return {};
  try {
    if (type === "waste") return checkWaste(field, source, values);
    return checkMonthly(source, values);
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
