import { cargoLabels } from "@/features/exit-bill/data";
import { BILL_PAGE_SIZE, billRows, type BillRow } from "@/features/fee/data";

export const SAFETY_PAGE_SIZE = BILL_PAGE_SIZE;

/** «نوع مواد» options of the raw materials section: `itemType` codes sent to the service. */
const ALLOWED_ITEM_TYPE_RANGES: [number, number][] = [
  [0x00, 0x0b],
  [0x20, 0x2b],
  [0x40, 0x4b],
  [0x60, 0x6b],
  [0x80, 0x85],
  [0x90, 0x96],
  [0xa0, 0xa8],
  [0xb0, 0xb6],
  [0xc0, 0xc6],
];

function isAllowedItemType(value: number) {
  return ALLOWED_ITEM_TYPE_RANGES.some(([start, end]) => value >= start && value <= end);
}

const RAW_MATERIAL_NAMES = [
  "فولاد",
  "آلومینیوم",
  "مس",
  "برنج",
  "چوب",
  "مواد پلیمری (گرانول و ...)",
  "لاستیک خام",
  "شیشه",
  "الیاف و پارچه",
  "کاغذ و مقوا",
  "روغن پایه صنعتی",
  "رنگ و رزین",
];

export const RAW_MATERIAL_TYPES: { value: number; label: string }[] = Object.entries(cargoLabels)
  .map(([code, label]) => ({ value: Number(code), label }))
  .filter((item) => isAllowedItemType(item.value));

export function rawMaterialTypeLabel(value: number | string | undefined) {
  const raw = Number(value);
  if (cargoLabels[raw]) return cargoLabels[raw];
  if (raw >= 0 && raw < RAW_MATERIAL_NAMES.length) return RAW_MATERIAL_NAMES[raw];
  return `نوع ${value}`;
}

export type RawMaterial = {
  id: string;
  itemType: number;
  description: string;
};

export type SafetyChecklistItem = {
  /** Backend key of the item, e.g. `e1`; needed when the checklist is saved again. */
  key?: string;
  question: string;
  isPassed: boolean;
};

export type SafetyChecklistSection = {
  /** Backend key of the section, e.g. `area`; needed when the checklist is saved again. */
  key?: string;
  title: string;
  /** Physical side of the details dialog the section sits on (the dialog itself is RTL). */
  side: "left" | "right";
  items: SafetyChecklistItem[];
  /** Whether this section is enabled; when false, its rows are shown as inactive. */
  isEnabled?: boolean;
  /** Whether this section carries an `enable` flag in the backend form. */
  hasEnable?: boolean;
};

/** `safetyForm` of `submitSafetyState`: section key -> item key -> checked. */
export type SafetyFormValues = Record<string, Record<string, boolean>>;

/** Turns the displayed checklist back into the payload the save endpoint expects. */
export function buildSafetyForm(checklist: SafetyChecklistSection[]): SafetyFormValues {
  const form: SafetyFormValues = {};
  for (const section of checklist) {
    if (!section.key) continue;
    const values: Record<string, boolean> = {};
    for (const item of section.items) {
      if (item.key) values[item.key] = item.isPassed;
    }
    values.enable = section.isEnabled !== false;
    form[section.key] = values;
  }
  return form;
}

export type SafetyRow = {
  id: number;
  /** Identifier of the company, used to read its safety detail. */
  companyId?: string;
  /** Identifier of the land, used to read its safety detail. */
  landId?: string;
  /** کد تفصیلی of the company, taken from the fee page rows. */
  companyCode: string;
  company: string;
  inspector: string;
  inspectionDate: string;
  inspectionTime: string;
  /** رتبه ایمنی in percent; null when the inspection is not registered yet. */
  score: number | null;
  /** یادداشت مأمور */
  note: string;
  checklist: SafetyChecklistSection[];
};

export type SafetyLevel = {
  label: string;
  color: string;
};

/** Sample scores that cycle over the rows, so the table shows every level. */
const SAMPLE_SCORES: (number | null)[] = [80, 60, 40, 10, null, 10, 60];

/** Sample checklist shared by every row until the inspection data is connected. */
export const CHECKLIST: SafetyChecklistSection[] = [
  {
    title: "اطفاء حریق",
    side: "right",
    items: [
      { question: "آیا بیمه آتش سوزی دارد؟", isPassed: true },
      { question: "آیا خاموش کننده های دستی دارد؟", isPassed: false },
      { question: "آیا سیستم اتوماتیک اطفاء حریق دارد؟", isPassed: true },
      { question: "آیا سیستم اتوماتیک اعلان حریق دارد؟", isPassed: true },
    ],
  },
  {
    title: "ساختمان ورودی و نگهبانی",
    side: "left",
    items: [
      { question: "آیا وضعیت ساختمان از نظر ایمنی و بهداشتی مناسب است؟", isPassed: true },
      {
        question:
          "آیا وضعیت منابع روشنایی وکابلها، کلیدها، پریزها و جعبه تقسیم ها، تابلوهای برق و کلیه دستگاههای برقی از نظر ایمنی وتامین برق و روشنایی لازم مطلوب است؟",
        isPassed: false,
      },
      {
        question: "آیا وضعیت ارگونومیک کلیه میزها و صندلیها و تطابق فرد با آنها و محیط کاری مطلوب است؟",
        isPassed: true,
      },
      { question: "آیا وضعیت سیستم گرمایش و سرمایش و سرامیش از نظر ایمنی و بهداشت مناسب است؟", isPassed: true },
    ],
  },
  {
    title: "سالن تولید",
    side: "right",
    items: [
      { question: "آیا کپسول آتش نشانی در همه فضاها به تعداد مناسب موجود می باشد؟", isPassed: true },
      { question: "آیا پرسنل شاغل مجهز به وسایل حفاظت فردی مناسب می باشند؟", isPassed: true },
      { question: "آیا پوستر، علائم و هشدارهای ایمنی در واحد نصب شده است؟", isPassed: false },
      { question: "آیا دارای تهویه مناسب می باشد؟", isPassed: false },
    ],
  },
  {
    title: "انبار",
    side: "left",
    items: [
      { question: "آیا انبار دارای قفسه بندی ایمن و مناسب می باشد؟", isPassed: true },
      { question: "آیا چیدمان و محل اقلام از جمله مواد آتش زا مناسب است؟", isPassed: true },
    ],
  },
];

/** The label and bar colour of a safety score. */
export function getSafetyLevel(score: number | null): SafetyLevel {
  if (score === null) return { label: "ثبت نشده", color: "var(--dash-accent)" };
  if (score >= 80) return { label: "کم خطر و تا حدی ایمن", color: "var(--dash-safety-high)" };
  if (score >= 60) return { label: "خطر متوسط", color: "var(--dash-safety-mid)" };
  if (score >= 40) return { label: "خطر بالا", color: "var(--dash-safety-warn)" };
  return { label: "خطر بسیار بالا", color: "var(--dash-safety-low)" };
}

const fromBillRow = (row: BillRow): SafetyRow => ({
  id: row.id,
  companyCode: row.code,
  company: row.company,
  inspector: "حمیدرضا جندقی",
  inspectionDate: row.date,
  inspectionTime: row.time,
  score: SAMPLE_SCORES[row.id % SAMPLE_SCORES.length] ?? null,
  note: "حتما خاموش کننده دستی در واحد قرار بگیرد!",
  checklist: CHECKLIST,
});

/** «وضعیت ایمنی»: the safety inspection of the companies listed on the fee page. */
export const safetyRows: SafetyRow[] = billRows.map(fromBillRow);
