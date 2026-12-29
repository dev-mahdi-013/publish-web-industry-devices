import wasmInit from "./hhis_wasm_utils_bg.wasm?init";
import * as bg from "./hhis_wasm_utils_bg.js";

let ready: Promise<void> | null = null;

function loadWasm() {
  ready ??= wasmInit({
    "./hhis_wasm_utils_bg.js": {
      __wbg___wbindgen_throw_4c88d8bf264fd984: bg.__wbg___wbindgen_throw_4c88d8bf264fd984,
      __wbg_Error_208446807d0d1e30: bg.__wbg_Error_208446807d0d1e30,
      __wbindgen_init_externref_table: bg.__wbindgen_init_externref_table,
      __wbindgen_generic_0000000000000001: bg.__wbindgen_generic_0000000000000001,
    },
  }).then((instance) => {
    const exports = instance.exports;
    bg.__wbg_set_wasm(exports);
    const start = (exports as { __wbindgen_start?: () => void }).__wbindgen_start;
    start?.();
  });
  return ready;
}

export {
  GarbageWasteFormula,
  MonthlyServiceFormula,
  WaterSewageFormula,
} from "./hhis_wasm_utils_bg.js";

export async function loadHhisWasm(): Promise<void> {
  await loadWasm();
}

export async function compressToJpeg(raw: Uint8Array): Promise<Uint8Array> {
  await loadWasm();
  return bg.compress_to_jpeg(raw);
}

export async function compressToPng(raw: Uint8Array): Promise<Uint8Array> {
  await loadWasm();
  return bg.compress_to_png(raw);
}

const OUR_SUB_FORMULA =
  "IF(branch_size == 0.5, 600000, IF(branch_size == 1.5 || branch_size == 1.25, 2250000, IF(branch_size == 0.75, 1050000, IF(branch_size == 1.0, 1500000, IF(branch_size == 2.0, 4500000, IF(branch_size == 4.0, 27000000, IF(branch_size == 2.5, 6750000, 600000)))))))";
const WATER_USAGE_COST_FORMULA =
  "IF(water_usage > permitted_water_usage, permitted_water_usage * 180000, water_usage * 180000)";
const EXCESS_WATER_USAGE_COST_FORMULA = "excess_water_usage * 1080000";
const NET_OUR_SUB_FORMULA = "(land_meterage / 3000000) * 240000000";
const HUMAN_WASTE_FORMULA = "(person_count * 30 * 10) / 1000.0";
const INDUSTRIAL_WASTE_FORMULA = "ROUND(water_usage / 2.5 , 0)";
const HUMAN_WASTE_COST_FORMULA = "(human_waste * 180000)";
const INDUSTRIAL_WASTE_COST_FORMULA = "(industrial_waste * 180000)";
const POLLUTION_FINES_FORMULA =
  "if(warn_count <= 3,warn_count * 0.3 * sewage_sum_month_cost,(0.9 + (warn_count - 3) * 0.6) * sewage_sum_month_cost)";
const TAX_FORMULA = "water_sewage_final_cost * 0.10";

export type WaterSewagePreviewInput = {
  waterUsage: number;
  permittedWaterUsage: number;
  branchSize: number;
  personsCount: number;
  landMeterage: number;
  warnCount: number;
};

export type WaterSewagePreview = {
  waterUsage: number;
  excessWaterUsage: number;
  ourSub: number;
  waterUsageCost: number;
  excessWaterUsageCost: number;
  waterUsageSumCost: number;
  netOurSub: number;
  humanWaste: number;
  industrialWaste: number;
  humanWasteCost: number;
  industrialWasteCost: number;
  sewageSumMonthCost: number;
  pollutionFines: number;
  sewageFinalCost: number;
  waterSewageFinalCost: number;
  tax: number;
};

export async function calculateWaterSewagePreview(
  input: WaterSewagePreviewInput,
): Promise<WaterSewagePreview> {
  await loadWasm();
  const formula = new bg.WaterSewageFormula(
    BigInt(Math.max(0, Math.round(input.waterUsage))),
    BigInt(Math.max(0, Math.round(input.permittedWaterUsage))),
    input.branchSize,
    input.personsCount,
    input.landMeterage,
    input.warnCount,
  );
  try {
    const ourSub = formula.run_our_sub_formula(OUR_SUB_FORMULA);
    const waterUsageCost = formula.run_water_usage_cost_formula(WATER_USAGE_COST_FORMULA, ourSub);
    const excess = formula.run_excess_water_usage_cost_formula(
      EXCESS_WATER_USAGE_COST_FORMULA,
      waterUsageCost,
    );
    const netOurSub = formula.run_net_our_sub_formula(
      NET_OUR_SUB_FORMULA,
      excess.excess_water_usage_cost,
    );
    const humanWaste = formula.run_human_waste_formula(HUMAN_WASTE_FORMULA, netOurSub);
    const industrialWaste = formula.run_industrial_waste_formula(
      INDUSTRIAL_WASTE_FORMULA,
      humanWaste,
    );
    const humanWasteCost = formula.run_human_waste_cost_formula(
      HUMAN_WASTE_COST_FORMULA,
      industrialWaste,
    );
    const industrialWasteCost = formula.run_industrial_waste_cost_formula(
      INDUSTRIAL_WASTE_COST_FORMULA,
      humanWasteCost,
    );
    const pollution = formula.run_pollution_fines_formula(
      POLLUTION_FINES_FORMULA,
      industrialWasteCost.industrial_waste_cost,
    );
    const tax = formula.run_tax_formula(TAX_FORMULA, pollution.water_sewage_final_cost);
    const preview: WaterSewagePreview = {
      waterUsage: Math.max(0, Math.round(input.waterUsage)),
      excessWaterUsage: Number(formula.get_excess_water_usage()),
      ourSub: Number(ourSub),
      waterUsageCost: Number(waterUsageCost),
      excessWaterUsageCost: Number(excess.excess_water_usage_cost),
      waterUsageSumCost: Number(excess.water_usage_sum_cost),
      netOurSub: Number(netOurSub),
      humanWaste,
      industrialWaste: Number(industrialWaste),
      humanWasteCost: Number(humanWasteCost),
      industrialWasteCost: Number(industrialWasteCost.industrial_waste_cost),
      sewageSumMonthCost: Number(industrialWasteCost.sewage_sum_month_cost),
      pollutionFines: Number(pollution.pollution_fines),
      sewageFinalCost: Number(pollution.sewage_final_cost),
      waterSewageFinalCost: Number(pollution.water_sewage_final_cost),
      tax: Number(tax),
    };
    excess.free();
    industrialWasteCost.free();
    pollution.free();
    return preview;
  } finally {
    formula.free();
  }
}
