export class ExcessWaterUsageCostResult {
    static __wrap(ptr) {
        const obj = Object.create(ExcessWaterUsageCostResult.prototype);
        obj.__wbg_ptr = ptr;
        ExcessWaterUsageCostResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ExcessWaterUsageCostResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_excesswaterusagecostresult_free(ptr, 0);
    }
    /**
     * @returns {bigint}
     */
    get excess_water_usage_cost() {
        const ret = wasm.__wbg_get_excesswaterusagecostresult_excess_water_usage_cost(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {bigint}
     */
    get water_usage_sum_cost() {
        const ret = wasm.__wbg_get_excesswaterusagecostresult_water_usage_sum_cost(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {bigint} arg0
     */
    set excess_water_usage_cost(arg0) {
        wasm.__wbg_set_excesswaterusagecostresult_excess_water_usage_cost(this.__wbg_ptr, arg0);
    }
    /**
     * @param {bigint} arg0
     */
    set water_usage_sum_cost(arg0) {
        wasm.__wbg_set_excesswaterusagecostresult_water_usage_sum_cost(this.__wbg_ptr, arg0);
    }
}
if (Symbol.dispose) ExcessWaterUsageCostResult.prototype[Symbol.dispose] = ExcessWaterUsageCostResult.prototype.free;

export class GarbageWasteFormula {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        GarbageWasteFormulaFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_garbagewasteformula_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get_garbage_count() {
        const ret = wasm.garbagewasteformula_get_garbage_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get_waste_count() {
        const ret = wasm.garbagewasteformula_get_waste_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} garbage_count
     * @param {number} waste_count
     */
    constructor(garbage_count, waste_count) {
        const ret = wasm.garbagewasteformula_new(garbage_count, waste_count);
        this.__wbg_ptr = ret;
        GarbageWasteFormulaFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {string} formula
     * @returns {bigint}
     */
    run_garbage_cost_formula(formula) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.garbagewasteformula_run_garbage_cost_formula(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @returns {bigint}
     */
    run_waste_cost_formula(formula) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.garbagewasteformula_run_waste_cost_formula(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {number} garbage_count
     */
    set_garbage_count(garbage_count) {
        wasm.garbagewasteformula_set_garbage_count(this.__wbg_ptr, garbage_count);
    }
    /**
     * @param {number} waste_count
     */
    set_waste_count(waste_count) {
        wasm.garbagewasteformula_set_waste_count(this.__wbg_ptr, waste_count);
    }
}
if (Symbol.dispose) GarbageWasteFormula.prototype[Symbol.dispose] = GarbageWasteFormula.prototype.free;

export class IndustrialWasteCostResult {
    static __wrap(ptr) {
        const obj = Object.create(IndustrialWasteCostResult.prototype);
        obj.__wbg_ptr = ptr;
        IndustrialWasteCostResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        IndustrialWasteCostResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_industrialwastecostresult_free(ptr, 0);
    }
    /**
     * @returns {bigint}
     */
    get industrial_waste_cost() {
        const ret = wasm.__wbg_get_industrialwastecostresult_industrial_waste_cost(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {bigint}
     */
    get sewage_sum_month_cost() {
        const ret = wasm.__wbg_get_industrialwastecostresult_sewage_sum_month_cost(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {bigint} arg0
     */
    set industrial_waste_cost(arg0) {
        wasm.__wbg_set_industrialwastecostresult_industrial_waste_cost(this.__wbg_ptr, arg0);
    }
    /**
     * @param {bigint} arg0
     */
    set sewage_sum_month_cost(arg0) {
        wasm.__wbg_set_industrialwastecostresult_sewage_sum_month_cost(this.__wbg_ptr, arg0);
    }
}
if (Symbol.dispose) IndustrialWasteCostResult.prototype[Symbol.dispose] = IndustrialWasteCostResult.prototype.free;

export class MonthlyServiceFormula {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        MonthlyServiceFormulaFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_monthlyserviceformula_free(ptr, 0);
    }
    /**
     * @returns {boolean}
     */
    get_land_is_factory() {
        const ret = wasm.monthlyserviceformula_get_land_is_factory(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {boolean}
     */
    get_land_is_service() {
        const ret = wasm.monthlyserviceformula_get_land_is_service(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {boolean}
     */
    get_land_is_warehouse() {
        const ret = wasm.monthlyserviceformula_get_land_is_warehouse(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {boolean}
     */
    get_land_is_workshop() {
        const ret = wasm.monthlyserviceformula_get_land_is_workshop(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    get_land_meterage() {
        const ret = wasm.monthlyserviceformula_get_land_meterage(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} land_meterage
     * @param {boolean} is_factory
     * @param {boolean} is_warehouse
     * @param {boolean} is_workshop
     * @param {boolean} is_service
     */
    constructor(land_meterage, is_factory, is_warehouse, is_workshop, is_service) {
        const ret = wasm.monthlyserviceformula_new(land_meterage, is_factory, is_warehouse, is_workshop, is_service);
        this.__wbg_ptr = ret;
        MonthlyServiceFormulaFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {string} formula
     * @returns {bigint}
     */
    run_monthly_service_cost_formula(formula) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.monthlyserviceformula_run_monthly_service_cost_formula(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {boolean} input
     */
    set_land_is_factory(input) {
        wasm.monthlyserviceformula_set_land_is_factory(this.__wbg_ptr, input);
    }
    /**
     * @param {boolean} input
     */
    set_land_is_service(input) {
        wasm.monthlyserviceformula_set_land_is_service(this.__wbg_ptr, input);
    }
    /**
     * @param {boolean} input
     */
    set_land_is_warehouse(input) {
        wasm.monthlyserviceformula_set_land_is_warehouse(this.__wbg_ptr, input);
    }
    /**
     * @param {boolean} input
     */
    set_land_is_workshop(input) {
        wasm.monthlyserviceformula_set_land_is_workshop(this.__wbg_ptr, input);
    }
    /**
     * @param {number} land_meterage
     */
    set_land_meterage(land_meterage) {
        wasm.monthlyserviceformula_set_land_meterage(this.__wbg_ptr, land_meterage);
    }
}
if (Symbol.dispose) MonthlyServiceFormula.prototype[Symbol.dispose] = MonthlyServiceFormula.prototype.free;

export class PollutionFinesResult {
    static __wrap(ptr) {
        const obj = Object.create(PollutionFinesResult.prototype);
        obj.__wbg_ptr = ptr;
        PollutionFinesResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        PollutionFinesResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_pollutionfinesresult_free(ptr, 0);
    }
    /**
     * @returns {bigint}
     */
    get pollution_fines() {
        const ret = wasm.__wbg_get_pollutionfinesresult_pollution_fines(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {bigint}
     */
    get sewage_final_cost() {
        const ret = wasm.__wbg_get_pollutionfinesresult_sewage_final_cost(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {bigint}
     */
    get water_sewage_final_cost() {
        const ret = wasm.__wbg_get_pollutionfinesresult_water_sewage_final_cost(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {bigint} arg0
     */
    set pollution_fines(arg0) {
        wasm.__wbg_set_pollutionfinesresult_pollution_fines(this.__wbg_ptr, arg0);
    }
    /**
     * @param {bigint} arg0
     */
    set sewage_final_cost(arg0) {
        wasm.__wbg_set_pollutionfinesresult_sewage_final_cost(this.__wbg_ptr, arg0);
    }
    /**
     * @param {bigint} arg0
     */
    set water_sewage_final_cost(arg0) {
        wasm.__wbg_set_pollutionfinesresult_water_sewage_final_cost(this.__wbg_ptr, arg0);
    }
}
if (Symbol.dispose) PollutionFinesResult.prototype[Symbol.dispose] = PollutionFinesResult.prototype.free;

export class WaterSewageFormula {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WaterSewageFormulaFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_watersewageformula_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get_branch_size() {
        const ret = wasm.watersewageformula_get_branch_size(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {bigint}
     */
    get_excess_water_usage() {
        const ret = wasm.watersewageformula_get_excess_water_usage(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get_land_meterage() {
        const ret = wasm.watersewageformula_get_land_meterage(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {bigint}
     */
    get_permitted_water_usage() {
        const ret = wasm.watersewageformula_get_permitted_water_usage(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get_persons_count() {
        const ret = wasm.watersewageformula_get_persons_count(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get_warn_count() {
        const ret = wasm.watersewageformula_get_warn_count(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {bigint}
     */
    get_water_usage() {
        const ret = wasm.watersewageformula_get_water_usage(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {bigint} water_usage
     * @param {bigint} permitted_water_usage
     * @param {number} branch_size
     * @param {number} persons_count
     * @param {number} land_meterage
     * @param {number} warn_count
     */
    constructor(water_usage, permitted_water_usage, branch_size, persons_count, land_meterage, warn_count) {
        const ret = wasm.watersewageformula_new(water_usage, permitted_water_usage, branch_size, persons_count, land_meterage, warn_count);
        this.__wbg_ptr = ret;
        WaterSewageFormulaFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {string} formula
     * @param {bigint} water_usage_cost
     * @returns {ExcessWaterUsageCostResult}
     */
    run_excess_water_usage_cost_formula(formula, water_usage_cost) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = BigInt.asIntN(64, water_usage_cost);
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_excess_water_usage_cost_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeFromExternrefTable0(r1);
            }
            return ExcessWaterUsageCostResult.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @param {bigint} industrial_waste
     * @returns {bigint}
     */
    run_human_waste_cost_formula(formula, industrial_waste) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = BigInt.asIntN(64, industrial_waste);
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_human_waste_cost_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @param {bigint} net_our_sub
     * @returns {number}
     */
    run_human_waste_formula(formula, net_our_sub) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = BigInt.asIntN(64, net_our_sub);
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_human_waste_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getFloat64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @param {bigint} human_waste_cost
     * @returns {IndustrialWasteCostResult}
     */
    run_industrial_waste_cost_formula(formula, human_waste_cost) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = BigInt.asIntN(64, human_waste_cost);
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_industrial_waste_cost_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeFromExternrefTable0(r1);
            }
            return IndustrialWasteCostResult.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @param {number} human_waste
     * @returns {bigint}
     */
    run_industrial_waste_formula(formula, human_waste) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = +human_waste;
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_industrial_waste_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @param {bigint} excess_water_usage_cost
     * @returns {bigint}
     */
    run_net_our_sub_formula(formula, excess_water_usage_cost) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = BigInt.asIntN(64, excess_water_usage_cost);
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_net_our_sub_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @returns {bigint}
     */
    run_our_sub_formula(formula) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_our_sub_formula(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @param {bigint} industrial_waste_cost
     * @returns {PollutionFinesResult}
     */
    run_pollution_fines_formula(formula, industrial_waste_cost) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = BigInt.asIntN(64, industrial_waste_cost);
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_pollution_fines_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeFromExternrefTable0(r1);
            }
            return PollutionFinesResult.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @param {bigint} water_sewage_final_cost
     * @returns {bigint}
     */
    run_tax_formula(formula, water_sewage_final_cost) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = BigInt.asIntN(64, water_sewage_final_cost);
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_tax_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {string} formula
     * @param {bigint} our_sub
     * @returns {bigint}
     */
    run_water_usage_cost_formula(formula, our_sub) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
            const val2 = BigInt.asIntN(64, our_sub);
            const ptr0 = passStringToWasm0(formula, wasm.__wbindgen_export, wasm.__wbindgen_export4);
            const len0 = WASM_VECTOR_LEN;
            wasm.watersewageformula_run_water_usage_cost_formula(retptr, this.__wbg_ptr, ptr0, len0, val2);
            var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeFromExternrefTable0(r2);
            }
            return r0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {number} branch_size
     */
    set_branch_size(branch_size) {
        wasm.watersewageformula_set_branch_size(this.__wbg_ptr, branch_size);
    }
    /**
     * @param {number} land_meterage
     */
    set_land_meterage(land_meterage) {
        wasm.watersewageformula_set_land_meterage(this.__wbg_ptr, land_meterage);
    }
    /**
     * @param {bigint} permitted_water_usage
     */
    set_permitted_water_usage(permitted_water_usage) {
        wasm.watersewageformula_set_permitted_water_usage(this.__wbg_ptr, permitted_water_usage);
    }
    /**
     * @param {number} persons_count
     */
    set_persons_count(persons_count) {
        wasm.watersewageformula_set_persons_count(this.__wbg_ptr, persons_count);
    }
    /**
     * @param {number} warn_count
     */
    set_warn_count(warn_count) {
        wasm.watersewageformula_set_warn_count(this.__wbg_ptr, warn_count);
    }
    /**
     * @param {bigint} water_usage
     */
    set_water_usage(water_usage) {
        wasm.watersewageformula_set_water_usage(this.__wbg_ptr, water_usage);
    }
}
if (Symbol.dispose) WaterSewageFormula.prototype[Symbol.dispose] = WaterSewageFormula.prototype.free;

/**
 * @param {number} meterage
 * @returns {number}
 */
export function calculate_land_vote_count(meterage) {
    const ret = wasm.calculate_land_vote_count(meterage);
    return ret;
}

/**
 * @param {Uint8Array | number[]} raw_data
 * @returns {Uint8Array}
 */
export function compress_to_jpeg(raw_data) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passArray8ToWasm0(raw_data, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.compress_to_jpeg(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v2 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export2(r0, r1 * 1, 1);
        return v2;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * @param {Uint8Array | number[]} raw_data
 * @returns {Uint8Array}
 */
export function compress_to_png(raw_data) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passArray8ToWasm0(raw_data, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.compress_to_png(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v2 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export2(r0, r1 * 1, 1);
        return v2;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}
export function __wbg_Error_208446807d0d1e30(arg0, arg1) {
    const ret = Error(getStringFromWasm0(arg0, arg1));
    return ret;
}
export function __wbg___wbindgen_throw_4c88d8bf264fd984(arg0, arg1) {
    throw new Error(getStringFromWasm0(arg0, arg1));
}
export function __wbindgen_generic_0000000000000001(arg0, arg1) {
    // Cast intrinsic for `Ref(String) -> Externref`.
    const ret = getStringFromWasm0(arg0, arg1);
    return ret;
}
export function __wbindgen_init_externref_table() {
    const table = wasm.__wbindgen_externrefs;
    table.set(0, undefined);
    table.set(1024, undefined);
    table.set(1025, null);
    table.set(1026, true);
    table.set(1027, false);
}
const ExcessWaterUsageCostResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_excesswaterusagecostresult_free(ptr, 1));
const GarbageWasteFormulaFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_garbagewasteformula_free(ptr, 1));
const IndustrialWasteCostResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_industrialwastecostresult_free(ptr, 1));
const MonthlyServiceFormulaFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_monthlyserviceformula_free(ptr, 1));
const PollutionFinesResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_pollutionfinesresult_free(ptr, 1));
const WaterSewageFormulaFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_watersewageformula_free(ptr, 1));

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__wbindgen_export3(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;


let wasm;
export function __wbg_set_wasm(val) {
    wasm = val;
}
