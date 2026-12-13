import { industryHttp } from "@/lib/industry-http";

type LandsSection = {
  /** Sum of the land areas in square metres. */
  sumMeterage?: number;
  /** Lands of the town, i.e. the units shown in «دیتای کلی». */
  countLands?: number;
  countDebtors?: number;
  /** Negative when the units owe the town. */
  sumDebts?: number;
};

type InvoicesSection = {
  sumWaterSewageLastMonth?: number;
  sumMonthlyServiceLastMonth?: number;
};

type WaterSection = {
  sumWaterUsageLastMonth?: number;
  sumExtraWaterUsageLastMonth?: number;
  countLands?: number;
  countLandsExtraWaterUsageLastMonth?: number;
};

type GarbageSection = {
  sumGarbageLastMonth?: number;
  sumWasteLastMonth?: number;
};

type WarnsSection = { countWarnsLastMonth?: number };

type LettersSection = {
  countTotalLettersLastMonth?: number;
  countRecLettersLastMonth?: number;
  countSendLettersLastMonth?: number;
};

type SafetySection = {
  countReviewedCompanies?: number;
  avgTownHseRate?: number;
};

type GuardSection = {
  /** Exit bills of last month and the ones the guard accepted. */
  sumLastMonth?: number;
  sumAcceptedLastMonth?: number;
  /** The car type seen most last month, i.e. «نوع خودرو». */
  mostCarsLastMonth?: number;
  /** How many cars of that type passed last month. */
  mostCarsCountLastMonth?: number;
  /** The load type seen most last month, i.e. «آیتم نوع بار». */
  mostCargoLastMonth?: number;
  /** How many loads of that type passed last month. */
  mostCargoCountLastMonth?: number;
};

/**
 * `GET …/dashboard/analysis/kpi` answers in two shapes: the town-boss route nests one section per department,
 * while every other department gets its own section at the root. Both are read through the same type.
 */
type FinancialSection = { lands?: LandsSection; invoices?: InvoicesSection };
type TechnicalSection = { water?: WaterSection; garbage?: GarbageSection; warns?: WarnsSection };

type ApiKpi = Partial<FinancialSection & TechnicalSection & LettersSection & SafetySection & GuardSection> & {
  financial?: FinancialSection;
  technical?: TechnicalSection;
  secretariat?: LettersSection;
  safety?: SafetySection;
  guard?: GuardSection;
};

/**
 * The KPI route of each role: the town boss reads the whole bundle, every other department only its own numbers.
 * Roles without a KPI route (and the CEO, whose route needs a company id) fall back to the town-boss route.
 */
const KPI_PATH_BY_ROLE: Record<number, string> = {
  0x15: "/tb/dashboard/analysis/kpi",
  0x16: "/safety/dashboard/analysis/kpi",
  0x17: "/technical/dashboard/analysis/kpi",
  0x19: "/financial/dashboard/analysis/kpi",
  0x20: "/guard/dashboard/analysis/kpi",
  0x25: "/ts/dashboard/analysis/kpi",
};

export type DashboardOverview = {
  /** Lands of the town, i.e. the units shown in «دیتای کلی». */
  unitsCount: number;
  /** Lands whose wallet balance is negative. */
  debtorCount: number;
  /** Sum of the debts, without the sign. */
  totalDebt: number;
  /** Sum of the land areas in square metres. */
  totalMeterage: number;
  /** Average safety rate of the reviewed companies, 0 when none is reviewed yet. */
  safetyAverage: number;
};

export type BillsSummary = {
  /** Exit bills of last month the guard accepted, i.e. «قبض تاییدی». */
  approvedBills: number;
  /** Exit bills of last month, i.e. «قبض خروج». */
  exitBills: number;
  /** Sum of the water and sewage costs, i.e. «جمع هزینه آب و فاضلاب». */
  waterSewageCost: number;
  /** Sum of the monthly subscriptions, i.e. «جمع اشتراک ماهانه». */
  monthlySubscriptionCost: number;
  /** Water used in the town last month and the excess part of it, in cubic metres. */
  waterUsage: number;
  waterExcess: number;
  /** Lands of the town and the ones that used extra water last month. */
  landsCount: number;
  landsExtraWaterUsageCount: number;
  /** Wastewater warns of last month. */
  warnsTotal: number;
  /** «سبد نخاله»: the waste recorded for the lands last month. */
  garbageTotal: number;
  /** «سبد زباله»: the garbage recorded for the lands last month. */
  wasteTotal: number;
  /** «نوع خودرو»: the car type code seen most last month. */
  mostCarType: number;
  /** How many cars of that type passed last month. */
  mostCarTypeCount: number;
  /** «آیتم نوع بار»: the load type code seen most last month. */
  mostCargo: number;
  /** How many loads of that type passed last month. */
  mostCargoCount: number;
};

export type MailSummary = {
  /** «نامه‌های دریافتی»: the inbox of the town last month. */
  received: number;
  /** «نامه‌های ارسالی»: the sent letters of the town last month. */
  sent: number;
};

/** Every dashboard card is fed from one read, so the page never lists the lands, bills and letters itself. */
export type DashboardData = {
  overview: DashboardOverview;
  bills: BillsSummary;
  mail: MailSummary;
};

const count = (value: number | undefined) => value ?? 0;

/** The numbers behind the cards; the active role decides which KPI route is read. */
export async function fetchDashboardData(roleTypeId?: number | null): Promise<DashboardData> {
  const path = (roleTypeId != null && KPI_PATH_BY_ROLE[roleTypeId]) || "/tb/dashboard/analysis/kpi";
  const kpi = await industryHttp<ApiKpi>(path);

  // A department route returns its own section at the root; the town-boss route nests it under its name.
  const financial = kpi?.financial ?? { lands: kpi?.lands, invoices: kpi?.invoices };
  const technical = kpi?.technical ?? { water: kpi?.water, garbage: kpi?.garbage, warns: kpi?.warns };
  const secretariat = kpi?.secretariat ?? kpi;
  const safety = kpi?.safety ?? kpi;
  const guard = kpi?.guard ?? kpi;
  const lands = financial?.lands;
  const invoices = financial?.invoices;
  const water = technical?.water;

  return {
    overview: {
      unitsCount: count(lands?.countLands),
      debtorCount: count(lands?.countDebtors),
      // The service reports the debt with its sign; the card shows the amount only.
      totalDebt: Math.abs(count(lands?.sumDebts)),
      totalMeterage: count(lands?.sumMeterage),
      safetyAverage: count(safety?.avgTownHseRate),
    },
    bills: {
      approvedBills: count(guard?.sumAcceptedLastMonth),
      exitBills: count(guard?.sumLastMonth),
      waterSewageCost: count(invoices?.sumWaterSewageLastMonth),
      monthlySubscriptionCost: count(invoices?.sumMonthlyServiceLastMonth),
      waterUsage: count(water?.sumWaterUsageLastMonth),
      waterExcess: count(water?.sumExtraWaterUsageLastMonth),
      landsCount: count(water?.countLands),
      landsExtraWaterUsageCount: count(water?.countLandsExtraWaterUsageLastMonth),
      warnsTotal: count(technical?.warns?.countWarnsLastMonth),
      garbageTotal: count(technical?.garbage?.sumGarbageLastMonth),
      wasteTotal: count(technical?.garbage?.sumWasteLastMonth),
      mostCarType: count(guard?.mostCarsLastMonth),
      mostCarTypeCount: count(guard?.mostCarsCountLastMonth),
      mostCargo: count(guard?.mostCargoLastMonth),
      mostCargoCount: count(guard?.mostCargoCountLastMonth),
    },
    mail: {
      received: count(secretariat?.countRecLettersLastMonth),
      sent: count(secretariat?.countSendLettersLastMonth),
    },
  };
}
