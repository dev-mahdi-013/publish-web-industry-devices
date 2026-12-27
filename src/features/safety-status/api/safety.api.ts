import { formatJalali } from "@/lib/date";
import { fromEpoch, industryHttp, industryPage } from "@/lib/industry-http";
import type { Paginated } from "@/shared/types/api";
import type {
  RawMaterial,
  SafetyChecklistSection,
  SafetyFormValues,
  SafetyRow,
} from "../data";

type ApiSafetyCompany = {
  _id: string;
  name?: string;
  landId?: string;
  landCodeId?: string;
  safetyRate?: number;
  reviewedDate?: number;
};

export type ApiSafetyDetail = {
  _id?: string;
  townId?: string;
  companyId?: string;
  landId?: string;
  companyName?: string;
  landCodeId?: string;
  reviewedBy?: string;
  reviewerName?: string;
  reviewedDate?: number;
  safetyRate?: number;
  description?: string;
  dangerRank?: number;
  safetyForm?: Record<string, Record<string, boolean | undefined> | undefined>;
};

const SECTION_TITLES: Record<string, string> = {
  area: "محوطه",
  boiler: "دیگ بخار",
  building: "ساختمان ورودی و نگهبانی",
  energy: "انرژی",
  environment: "محیط زیست",
  generator: "ترانسفورماتور",
  hygiene: "سالن بهداشت",
  laboratory: "آزمایشگاه",
  powerBoard: "تابلو برق",
  productionHall: "سالن تولید",
  store: "انبار",
  turnOffFire: "اطفاء حریق",
  workshop: "کارگاه جوش، تراش و ...",
};

/** Section order of the design: the right column first, then the left column. */
const SECTION_ORDER = [
  "turnOffFire",
  "productionHall",
  "powerBoard",
  "hygiene",
  "energy",
  "area",
  "building",
  "store",
  "boiler",
  "laboratory",
  "generator",
  "workshop",
  "environment",
] as const;

const sectionOrder = (key?: string) => {
  const index = SECTION_ORDER.indexOf(key as (typeof SECTION_ORDER)[number]);
  return index === -1 ? SECTION_ORDER.length : index;
};

/** Physical column of each section in the design. */
const SECTION_SIDE: Record<string, "left" | "right"> = {
  turnOffFire: "right",
  productionHall: "right",
  powerBoard: "right",
  hygiene: "right",
  energy: "right",
  area: "right",
  building: "left",
  store: "left",
  boiler: "left",
  laboratory: "left",
  generator: "left",
  workshop: "left",
  environment: "left",
};

/** Exact question text of each checklist item, in the order the form sends it. */
const SAFETY_QUESTIONS: Record<string, readonly string[]> = {
  turnOffFire: [
    "آیا بیمه آتش سوزی دارد؟",
    "آیا خاموش کننده های دستی دارد؟",
    "آیا سیستم اطفاء حریق دارد؟",
    "آیا سیستم اعلام حریق دارد؟",
  ],
  productionHall: [
    "آیا کپسول آتش نشانی در همه قفسه‌ها به تعداد مناسب موجود می باشد؟",
    "آیا پرسنل شاغل محله به وسایل حفاظت فردی مناسب می باشند؟",
    "آیا پوستر، علائم و هشدارهای ایمنی در واحد نصب شده است؟",
    "آیا دارای تهویه مناسب می باشد؟",
    "آیا دارای جعبه کمک‌های اولیه می باشد؟",
    "آیا دارای جعبه کمک‌های اولیه می باشد؟",
    "آیا کارکنان نحوه استفاده از کپسول و یا سیستم فایرابان را بلدند؟",
    "آیا دارای سیستم اعلام و اطفاء حریق می باشد؟",
  ],
  powerBoard: [
    "آیا تابلو دارای سیستم اتصال به زمین است؟",
    "آیا بدنه تابلوهای برق سالم و بدون عیب و آسیب فیزیکی است؟",
    "آیا تابلو های برق دارای قفل بوده و همواره بسته می باشد؟",
    "آیا تابلو مجهز به سایر سیستم های حفاظتی مناسب (ایبر، فیوز، بی متال و...) است؟",
  ],
  hygiene: [
    "آیا لوازم کمکهای اولیه مناسب در دسترس است؟",
    "آیا تعدادی از کارکنان آموزشهای لازم در مورد کمکهای اولیه و امداد و نجات را آموخته اند؟",
  ],
  energy: [
    "آیا وسایل روشنایی کم مصرف استفاده می شود؟",
    "آیا تمهیدات جهت حفاظت استفاده از نور خورشید در نظر گرفته شده است؟",
  ],
  area: [
    "آیا حرائم ضوابط ساخت و ساز رعایت شده است؟",
    "آیا امکان تردد خودرو آتش نشانی وجود دارد؟",
    "آیا اشیاء و تجهیزات اضافی و بلا استفاده درمحوطه یا داخل ساختمان وجود دارد؟",
    "آیا مسیر تردد و محلهای توقف نصب تجهیزات و مشتریان و افراد متفرقه با خطوط مشخص مجزا شده اند؟",
    "آیا اطفای سریع طبق ضوابط ساخت و ساز رعایت شده است؟",
  ],
  building: [
    "آیا وضعیت ساختمان از نظر ایمنی و بهداشتی مناسب است؟",
    "آیا وضعیت منابع روشنایی، کابلها، پریزها و جعبه تقسیم ها، تابلوهای برق و کلیه دستگاههای برقی از نظر ایمنی و تامین برق و روشنایی لازم مطلوب است؟",
    "آیا وضعیت اکوستیک کلیه مزرعه ها و مندلها و نواقص فرد با آنها و محیط کاری مطلوب است؟",
    "آیا وضعیت سیستم گرمایش و سرمایش از نظر ایمنی و بهداشت مناسب است؟",
  ],
  store: [
    "آیا انبار دارای قفسه بندی ایمن و مناسب می باشد؟",
    "آیا چیدمان و محل اقلام از جمله مواداش تع مناسب است؟",
    "آیا انبار دارای تجهیزات اطفا و یا اعلان حریق می باشد؟",
    "آیا وضعیت تابلو برق در انبار مناسب است؟",
  ],
  boiler: [
    "آیا دیگ بخار به صورت دوره ای به لحاظ ایمنی کنترل می شود؟",
    "آیا دیگ بخار دارای چک لیست و گواهینامه ایمنی می باشد؟",
    "آیا بخش دیگ بخار دارای حفاظ مناسب می باشد؟",
  ],
  laboratory: [
    "آیا آزمایشگاه دارای تهویه مناسب و تجهیزات ایمنی مانند چشم شویی مناسب می باشد؟",
    "آیا نگهداری موادشیمیایی در آزمایشگاه به نحو مناسبی صورت می گیرد؟",
  ],
  generator: [
    "آیا ترانسفورماتور دارای حفاظ مناسب می باشد؟",
    "آیا مخزن کاور پیل دریل ترانسفورماتور ایمن می باشد و همچنین آب دستگاه دریل ریخته شده است؟",
  ],
  workshop: ["آیا کارگاه مجهز به وسایل حفاظت فردی مناسب می باشد؟"],
  environment: [
    "آیا سیستم‌های حفاظتی، صوتی و ویژه واحد به صورت صحیح و اصولی مدیریت می شوند؟",
    "آیا محل تردد در تصفیه خانه/پیش تصفیه دارای حفاظ مناسبی است؟",
    "آیا تصفیه خانه/پیش تصفیه دارای تجهیزات ایمنی (کپسول هوا، دتکتور گاز H2S، ماسک تنفسی و ...) می باشد؟",
    "آیا تصفیه خانه/پیش تصفیه دارای عملکرد مناسب می باشد؟",
  ],
};

/** Builds the checklist sections of the detail dialog from the backend safety form. */
export function buildSafetyChecklist(
  safetyForm: ApiSafetyDetail["safetyForm"],
): SafetyChecklistSection[] {
  if (!safetyForm) return [];
  const sections: SafetyChecklistSection[] = [];
  for (const [key, value] of Object.entries(safetyForm)) {
    if (!value || typeof value !== "object") continue;
    const items: SafetyChecklistSection["items"] = [];
    let index = 0;
    for (const [itemKey, itemValue] of Object.entries(value)) {
      if (itemKey === "enable") continue;
      index += 1;
      const question = SAFETY_QUESTIONS[key]?.[index - 1] ?? `مورد ${index}`;
      items.push({ key: itemKey, question, isPassed: itemValue === true });
    }
    if (items.length === 0) continue;
    sections.push({
      key,
      title: SECTION_TITLES[key] ?? key,
      side: SECTION_SIDE[key] ?? "right",
      items,
      isEnabled: value?.enable !== false,
      hasEnable: Object.prototype.hasOwnProperty.call(value, "enable"),
    });
  }

  // The backend object order is not the design order, so put each section where the design shows it.
  sections.sort((a, b) => sectionOrder(a.key) - sectionOrder(b.key));
  return sections;
}

/** Role scope of the safety routes: the town boss reads `/tb/safety`, the safety agent `/safety/companies`. */
export type SafetyScope = "town" | "safety";

/** An unchecked checklist with the backend keys (`e1`…), used when a company has no safety record yet. */
export function buildEmptySafetyChecklist(): SafetyChecklistSection[] {
  const SECTIONS_WITH_ENABLE = new Set([
    "area",
    "boiler",
    "building",
    "environment",
    "generator",
    "laboratory",
    "store",
    "workshop",
  ]);
  const sections: SafetyChecklistSection[] = Object.entries(SAFETY_QUESTIONS).map(
    ([key, questions]) => ({
      key,
      title: SECTION_TITLES[key] ?? key,
      side: SECTION_SIDE[key] ?? "right",
      isEnabled: true,
      hasEnable: SECTIONS_WITH_ENABLE.has(key),
      items: questions.map((question, index) => ({
        key: `e${index + 1}`,
        question,
        isPassed: false,
      })),
    }),
  );
  sections.sort((a, b) => sectionOrder(a.key) - sectionOrder(b.key));
  return sections;
}

const EMPTY = "——";

const clockOf = (value: number | undefined) => {
  const iso = fromEpoch(value);
  if (!iso) return EMPTY;
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};

/**
 * One page of the companies with their safety score; a company that is not reviewed yet has no rate.
 * The search runs on the server (`searchKeyword` of `/tb/safety/readCompanies`).
 */
export async function fetchSafetyRows(
  page = 1,
  searchKeyword = "",
  scope: SafetyScope = "town",
): Promise<Paginated<SafetyRow>> {
  const result = await industryPage<ApiSafetyCompany, Omit<SafetyRow, "id">>(
    scope === "safety" ? "/safety/companies/readCompanies" : "/tb/safety/readCompanies",
    { page, searchKeyword: searchKeyword.trim() || undefined },
    (item) => ({
      companyId: item._id,
      landId: item.landId,
      companyCode: item.landCodeId ?? EMPTY,
      company: item.name ?? EMPTY,
      // The list route does not send the reviewer; the details dialog would read it per land.
      inspector: EMPTY,
      inspectionDate: formatJalali(fromEpoch(item.reviewedDate)),
      inspectionTime: clockOf(item.reviewedDate),
      score: item.safetyRate == null ? null : Math.ceil(item.safetyRate),
      note: "",
      checklist: [],
    }),
  );

  // The row id stays unique across the pages the pager and the mobile feed read.
  const offset = (result.page - 1) * (result.pageSize || result.items.length);

  return {
    ...result,
    items: result.items.map((row, index) => ({ ...row, id: offset + index })),
  };
}

export async function fetchSafetyRequests(
  page = 1,
  searchKeyword = "",
): Promise<Paginated<SafetyRow>> {
  const result = await industryPage<
    {
      _id: string;
      townId?: string;
      companyId?: string;
      landId?: string;
      companyName?: string;
      landCodeId?: string;
      requestDate?: number;
      reviewed?: boolean;
    },
    Omit<SafetyRow, "id">
  >(
    "/safety/reviewRequests/read",
    { page, searchKeyword: searchKeyword.trim() || undefined },
    (item) => ({
      companyId: item.companyId,
      landId: item.landId,
      companyCode: item.landCodeId ?? EMPTY,
      company: item.companyName ?? EMPTY,
      // The list route does not send the reviewer; the details dialog reads it per land.
      inspector: EMPTY,
      inspectionDate: formatJalali(fromEpoch(item.requestDate)),
      inspectionTime: clockOf(item.requestDate),
      score: null,
      note: "",
      checklist: [],
    }),
  );

  // The row id stays unique across the pages the pager and the mobile feed read.
  const offset = (result.page - 1) * (result.pageSize || result.items.length);

  return {
    ...result,
    items: result.items.map((row, index) => ({ ...row, id: offset + index })),
  };
}
export async function fetchSafetyDetail(
  companyId: string,
  landId: string,
  scope: SafetyScope = "town",
): Promise<ApiSafetyDetail> {
  const path =
    scope === "safety"
      ? `/safety/companies/${companyId}/${landId}/readSafety`
      : `/tb/safety/${companyId}/${landId}/readSafety`;
  return industryHttp<ApiSafetyDetail>(path);
}

type ApiRawMaterial = { _id?: string; itemType?: number; description?: string };

/** «مواد اولیه» of one company/land, as `rawMaterials/read` returns it. */
export async function fetchRawMaterials(companyId: string, landId: string): Promise<RawMaterial[]> {
  const result = await industryHttp<ApiRawMaterial[]>(
    `/safety/companies/${companyId}/${landId}/rawMaterials/read`,
  );
  const rows = Array.isArray(result) ? result : [];
  return rows.map((item) => ({
    id: item._id ?? "",
    itemType: Number(item.itemType ?? 0),
    description: item.description ?? "",
  }));
}

/** `POST /safety/companies/:companyId/:landId/rawMaterials/add`. */
export async function addRawMaterial(
  companyId: string,
  landId: string,
  payload: { itemType: number; description: string },
): Promise<RawMaterial> {
  const result = await industryHttp<ApiRawMaterial>(
    `/safety/companies/${companyId}/${landId}/rawMaterials/add`,
    {
      method: "POST",
      body: payload,
      headers: { "Idempotency-Key": crypto.randomUUID() },
    },
  );
  return {
    id: result?._id ?? "",
    itemType: Number(result?.itemType ?? payload.itemType),
    description: result?.description ?? payload.description,
  };
}

/** `POST /safety/companies/:companyId/:landId/rawMaterials/:itemId/remove`. */
export async function removeRawMaterial(
  companyId: string,
  landId: string,
  itemId: string,
): Promise<void> {
  await industryHttp(`/safety/companies/${companyId}/${landId}/rawMaterials/${itemId}/remove`, {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID() },
  });
}

/** `POST /safety/companies/:companyId/:landId/submitSafetyState`, as the docs describe. */
export async function submitSafetyState(
  companyId: string,
  landId: string,
  payload: { description: string; dangerRank: number; safetyForm: SafetyFormValues },
) {
  return industryHttp(`/safety/companies/${companyId}/${landId}/submitSafetyState`, {
    method: "POST",
    body: payload,
  });
}
