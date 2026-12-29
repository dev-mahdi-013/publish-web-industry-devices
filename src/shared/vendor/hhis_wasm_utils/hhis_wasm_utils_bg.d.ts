export function __wbg_set_wasm(val: WebAssembly.Exports): void;
export function __wbg___wbindgen_throw_4c88d8bf264fd984(arg0: number, arg1: number): void;
export function __wbg_Error_208446807d0d1e30(arg0: unknown, arg1: unknown): Error;
export function __wbindgen_init_externref_table(): void;
export function __wbindgen_generic_0000000000000001(arg0: unknown, arg1: unknown): void;
export function compress_to_jpeg(raw_data: Uint8Array | number[]): Uint8Array;
export function compress_to_png(raw_data: Uint8Array | number[]): Uint8Array;

export class GarbageWasteFormula {
  constructor(garbage_count: number, waste_count: number);
  run_garbage_cost_formula(formula: string): bigint;
  run_waste_cost_formula(formula: string): bigint;
  free(): void;
}

export class MonthlyServiceFormula {
  constructor(
    land_meterage: number,
    is_factory: boolean,
    is_warehouse: boolean,
    is_workshop: boolean,
    is_service: boolean,
  );
  run_monthly_service_cost_formula(formula: string): bigint;
  free(): void;
}

export class ExcessWaterUsageCostResult {
  excess_water_usage_cost: bigint;
  water_usage_sum_cost: bigint;
  free(): void;
}

export class IndustrialWasteCostResult {
  industrial_waste_cost: bigint;
  sewage_sum_month_cost: bigint;
  free(): void;
}

export class PollutionFinesResult {
  pollution_fines: bigint;
  sewage_final_cost: bigint;
  water_sewage_final_cost: bigint;
  free(): void;
}

export class WaterSewageFormula {
  constructor(
    water_usage: bigint,
    permitted_water_usage: bigint,
    branch_size: number,
    persons_count: number,
    land_meterage: number,
    warn_count: number,
  );
  get_excess_water_usage(): bigint;
  run_our_sub_formula(formula: string): bigint;
  run_water_usage_cost_formula(formula: string, our_sub: bigint): bigint;
  run_excess_water_usage_cost_formula(
    formula: string,
    water_usage_cost: bigint,
  ): ExcessWaterUsageCostResult;
  run_net_our_sub_formula(formula: string, excess_water_usage_cost: bigint): bigint;
  run_human_waste_formula(formula: string, net_our_sub: bigint): number;
  run_industrial_waste_formula(formula: string, human_waste: number): bigint;
  run_human_waste_cost_formula(formula: string, industrial_waste: bigint): bigint;
  run_industrial_waste_cost_formula(
    formula: string,
    human_waste_cost: bigint,
  ): IndustrialWasteCostResult;
  run_pollution_fines_formula(
    formula: string,
    industrial_waste_cost: bigint,
  ): PollutionFinesResult;
  run_tax_formula(formula: string, water_sewage_final_cost: bigint): bigint;
  free(): void;
}
