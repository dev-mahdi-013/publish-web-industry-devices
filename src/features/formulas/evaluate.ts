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

const bigArg = (value: number | undefined, fallback: bigint) =>
  value !== undefined && Number.isFinite(value)
    ? BigInt(Math.trunc(value))
    : fallback;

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

function checkWater(
  field: string,
  source: string,
  formulas: Record<string, string>,
  values: Record<string, number>,
): FormulaCheck {
  const formula = new WaterSewageFormula(
    bigCount(values.water_usage),
    bigCount(values.permitted_water_usage),
    num(values.branch_size),
    num(values.person_count),
    num(values.land_meterage),
    num(values.warn_count),
  );
  const sourceFor = (key: string) =>
    key === field ? source : formulas[key]?.trim() || "0";
  let ourSub = 0n;
  let waterUsageCost = 0n;
  let excessWaterUsageCost = 0n;
  let netOurSub = 0n;
  let humanWaste = 0;
  let industrialWaste = 0n;
  let humanWasteCost = 0n;
  let industrialWasteCost = 0n;
  let pollutionFines = 0n;
  let waterSewageFinalCost = 0n;
  let result = 0;

  try {
    for (const key of waterFields) {
      const text = sourceFor(key);
      switch (key) {
        case "ourSub":
          ourSub = formula.run_our_sub_formula(text);
          result = Number(ourSub);
          break;
        case "waterUsageCost":
          waterUsageCost = formula.run_water_usage_cost_formula(text, ourSub);
          result = Number(waterUsageCost);
          break;
        case "excessWaterUsageCost": {
          const output = formula.run_excess_water_usage_cost_formula(
            text,
            waterUsageCost,
          );
          excessWaterUsageCost = output.excess_water_usage_cost;
          result = Number(excessWaterUsageCost);
          safeFree(output);
          break;
        }
        case "netOurSub":
          netOurSub = formula.run_net_our_sub_formula(
            text,
            excessWaterUsageCost,
          );
          result = Number(netOurSub);
          break;
        case "humanWaste":
          humanWaste = formula.run_human_waste_formula(
            text,
            bigArg(values.net_our_sub, netOurSub),
          );
          result = humanWaste;
          break;
        case "industrialWaste":
          industrialWaste = formula.run_industrial_waste_formula(
            text,
            num(values.human_waste),
          );
          result = Number(industrialWaste);
          break;
        case "humanWasteCost":
          humanWasteCost = formula.run_human_waste_cost_formula(
            text,
            bigArg(values.industrial_waste, industrialWaste),
          );
          result = Number(humanWasteCost);
          break;
        case "industrialWasteCost": {
          const output = formula.run_industrial_waste_cost_formula(
            text,
            bigArg(values.human_waste_cost, humanWasteCost),
          );
          industrialWasteCost = output.industrial_waste_cost;
          result = Number(industrialWasteCost);
          safeFree(output);
          break;
        }
        case "pollutionFines": {
          const output = formula.run_pollution_fines_formula(
            text,
            industrialWasteCost,
          );
          pollutionFines = output.pollution_fines;
          waterSewageFinalCost = output.water_sewage_final_cost;
          result = Number(pollutionFines);
          safeFree(output);
          break;
        }
        case "tax":
          result = Number(
            formula.run_tax_formula(
              text,
              bigArg(values.water_sewage_final_cost, waterSewageFinalCost),
            ),
          );
          break;
      }
      if (key === field) break;
    }
    return { valid: true, result };
  } finally {
    safeFree(formula);
  }
}

export function checkFormula(
  type: FormulaTabId,
  field: string,
  source: string,
  formulas: Record<string, string>,
  values: Record<string, number>,
): FormulaCheck {
  if (!source.trim()) return {};
  try {
    if (type === "waste") return checkWaste(field, source, values);
    if (type === "monthly") return checkMonthly(source, values);
    return checkWater(field, source, formulas, values);
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
