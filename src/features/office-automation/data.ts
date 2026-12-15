import type { StatusTone } from "@/shared/components/StatusChip";

/** «مکاتبات اداری» tabs of the toolbar. */
export const letterTabs = [
  { id: "draft", label: "پیش نویس" },
  { id: "sent", label: "ارسالی" },
  { id: "inbox", label: "دریافتی" },
  { id: "internal", label: "داخلی" },
] as const;

export type LetterTabId = (typeof letterTabs)[number]["id"];

/** Rows per page of the letters table. */
export const LETTER_PAGE_SIZE = 8;

/**
 * «Automation create letter date» of the automation doc: the issue date is sent as this enum.
 * 0x01 = Today, 0x02 = Yesterday.
 */
export const letterDateOptions = [
  { id: "1", label: "امروز" },
  { id: "2", label: "دیروز" },
] as const;

/** `sortBy` orders of the automation doc. */
export type LetterSortId = "newest" | "lastUpdated" | "oldest";

export const letterSortOptions = [
  // 0x01 CreatedDateDesc
  { id: "newest", label: "جدیدترین ویرایش" },
  // 0x02 UpdatedDateDesc
  { id: "lastUpdated", label: "آخرین ویرایش" },
  // 0x03 UpdatedDateASC
  { id: "oldest", label: "قدیمی‌ترین ویرایش" },
] as const;

export type LetterStatus =
  | "draft"
  | "waiting"
  | "submitted"
  | "underReview"
  | "cancellationRequested"
  | "cancelled"
  | "archived";
export type LetterPriority = "low" | "normal" | "high" | "critical";
export type LetterClassification = "public" | "secret";

export const letterStatusStyles: Record<LetterStatus, { label: string; tone: StatusTone }> = {
  draft: { label: "پیش‌نویس", tone: "neutral" },
  waiting: { label: "در انتظار", tone: "neutral" },
  submitted: { label: "ارسال شده", tone: "info" },
  underReview: { label: "در حال بررسی", tone: "warning" },
  cancellationRequested: { label: "درخواست ابطال", tone: "warning" },
  cancelled: { label: "لغو شده", tone: "danger" },
  archived: { label: "بایگانی شده", tone: "neutral" },
};

// Priority and classification reuse the tones of the status pill, so every chip of the table is
// drawn from the same palette.
export const letterPriorityStyles: Record<LetterPriority, { label: string; tone: StatusTone }> = {
  low: { label: "کم", tone: "neutral" },
  normal: { label: "عادی", tone: "amber" },
  high: { label: "بالا", tone: "warning" },
  critical: { label: "بحرانی", tone: "danger" },
};

export const letterClassificationStyles: Record<
  LetterClassification,
  { label: string; tone: StatusTone }
> = {
  public: { label: "غیر محرمانه", tone: "success" },
  secret: { label: "سری", tone: "danger" },
};

/** «ارسال به»: the people and companies the compose dialog sends the letter to. */
export const letterRecipients = [
  "مدرن",
  "محمد حسین محمدی",
  "رضا وصالی",
  "سمیرا کریمی",
  "دبیرخانه شهرک صنعتی",
  "Tesla Company",
  "Microsoft Company",
];

/**
 * «وضعیت» dropdown of the toolbar. Draft is not a valid `state` filter of `readLetters`
 * (drafts come from `readType=1`), so it is left out of this list.
 */
export const letterStatusFilterOptions = [
  ...Object.entries(letterStatusStyles)
    .filter(([id]) => id !== "draft")
    .map(([id, style]) => ({ id, label: style.label })),
];

/** «اولویت» dropdown of the toolbar. */
export const letterPriorityFilterOptions = Object.entries(letterPriorityStyles).map(
  ([id, style]) => ({ id, label: style.label }),
);

export type LetterAttachment = {
  id: number;
  name: string;
  size: string;
  /** The stored file id, used to read the file itself. */
  fileId?: string;
  /** The record id of the letter file; the draft's removeFile route takes this one. */
  apiFileId?: string;
};

export type LetterTimelineTone = "neutral" | "info" | "success" | "warning" | "accent";

export type LetterTimelineItem = {
  id: number;
  /** What happened, e.g. «ارجاع شده». */
  action: string;
  actor: string;
  date: string;
  time: string;
  note?: string;
  tone: LetterTimelineTone;
  /** Optional route, status and file details of the step. */
  from?: string;
  to?: string;
  /** Names of the people behind the «از» and «به» parties. */
  fromName?: string;
  /** Role id of the «از» party, when the API sends it (used to tell the town boss's own letters apart). */
  fromUserRoleId?: string;
  /** Role id of the «به» party, when the API sends it. */
  toUserRoleId?: string;
  /** Party type of the «به» side, when the API sends it (e.g. townDepartment). */
  fromType?: string;
  toType?: string;
  /** End date of the flow step: 0 means still active, >0 means ended. */
  endDate?: number | null;
  toName?: string;
  /** Grey label next to the «از» party, e.g. «داخلی شهرک». */
  scope?: string;
  status?: LetterStatus;
  priority?: LetterPriority;
  classification?: LetterClassification;
  attachments?: LetterAttachment[];
  /** Server id of the flow step, used to download its attachments. */
  apiFlowId?: string;
  /** Target the flow step links the letter to, when the API sends one. */
  linkSendTarget?: unknown;
};

export type LetterFromTo = {
  type?: string;
  data?: {
    id?: string | number;
    province?: number;
    townName?: string;
    companyName?: string;
    department?: number | string | null;
    userRoleId?: number | string | null;
  };
};

export type OfficeLetter = {
  id: number;
  /** Letter id in the automation service. */
  apiId?: string;
  tab: LetterTabId;
  /** ارسال از */
  sender: string;
  /** ارسال به */
  receiver: string;
  company?: string;
  /** Raw parties and flow are retained for role-aware operation permissions. */
  fromParty?: LetterFromTo | null;
  toParty?: LetterFromTo | null;
  letterFlow?: Array<{
    _id?: string;
    id?: string;
    from?: LetterFromTo | null;
    to?: LetterFromTo | null;
    endDate?: number | null;
    comment?: string;
    priority?: number | string;
    linkSendTarget?: unknown;
  }>;
  hasLinkedCompany?: boolean;
  /** Target the letter links to, when the API sends one at the root. */
  linkSendTarget?: unknown;
  /** Map of role id -> seen timestamp, used to highlight unread rows. */
  seen?: Record<string, number | string>;
  /** Last update time of the letter, used to compare against `seen`. */
  updatedDate?: number | string;
  /** تیتر */
  title: string;
  /** شماره */
  number: string;
  status: LetterStatus;
  priority: LetterPriority;
  classification: LetterClassification;
  /** تاریخ */
  date: string;
  body: string;
  /** The body as HTML, when the server stored markup for it. */
  bodyHtml?: string;
  /** The create-date enum the server stored: 1 = امروز, 2 = دیروز. */
  issueDay?: 1 | 2;
  /** Pages of the body when the server sends more than one. */
  pages?: string[];
  attachments: LetterAttachment[];
  timeline: LetterTimelineItem[];
};

const TITLES = [
  "درخواست تخصیص زمین صنعتی",
  "قطع درختان خشک سطح شهرک",
  "اعلام آمادگی برای بازدید دوره‌ای",
  "درخواست افزایش ظرفیت برق",
  "اعتراض به قبض آب و فاضلاب",
  "درخواست صدور مجوز تعمیرات",
  "گزارش عملکرد شش ماهه",
  "دعوت به جلسه هم‌اندیشی",
  "پیگیری پرونده واحد صنعتی",
];

const SENDERS = [
  "شرکت پشم آوران مستانه",
  "شرکت صنایع فلزی آریا",
  "شرکت تولیدی پارس نخ",
  "شرکت پتروشیمی خلیج فارس",
  "شرکت لبنیات دامداران",
  "شرکت کاشی و سرامیک الوند",
];

const RECEIVERS = [
  "شهرک صنعتی ایا",
  "مدیر عامل شهرک صنعتی",
  "دفتر مدیریت شهرک صنعتی",
  "واحد بهره‌برداری",
];

const STATUSES: LetterStatus[] = [
  "waiting",
  "submitted",
  "underReview",
  "cancellationRequested",
  "cancelled",
  "archived",
];
const PRIORITIES: LetterPriority[] = ["low", "normal", "high", "critical"];
const CLASSIFICATIONS: LetterClassification[] = ["public", "secret"];

const ATTACHMENTS: LetterAttachment[] = [
  { id: 1, name: "photo_1398000392192.jpg", size: "560 KB" },
  { id: 2, name: "1212.pdf", size: "512 KB" },
  { id: 3, name: "1398000392192.docx", size: "1.2 MB" },
];

const BODY = [
  "با سلام و احترام؛",
  "به استحضار می‌رساند پیرو مکاتبات انجام شده و بررسی‌های صورت گرفته، موضوع مطرح شده در نامه حاضر مطابق با مقررات و آیین‌نامه‌های جاری شهرک صنعتی در دستور کار قرار گرفت. خواهشمند است دستور فرمایید اقدامات لازم در این خصوص صورت پذیرد.",
  "پیشاپیش از همکاری و توجه شما سپاسگزاریم.",
].join("\n\n");

const pick = <T,>(list: readonly T[], index: number): T => list[index % list.length]!;

const timelineOf = (): LetterTimelineItem[] => [
  {
    id: 1,
    action: "ثبت شده",
    actor: "کارشناس مکاتبات",
    date: "1404/03/10",
    time: "09:12",
    note: "نامه در سامانه ثبت و برای بررسی ارسال شد.",
    tone: "neutral",
  },
  {
    id: 2,
    action: "ارجاع شده",
    actor: "مدیر عامل شهرک صنعتی",
    date: "1404/03/11",
    time: "11:40",
    note: "برای بررسی به واحد بهره‌برداری ارجاع شد.",
    tone: "info",
    from: "مدیر ایمنی",
    fromName: "اصغر پورنژاد",
    scope: "داخلی شهرک",
    to: "مدیر مالی",
    toName: "رضا حسین زاده",
    priority: "normal",
    attachments: ATTACHMENTS.slice(0, 2),
  },
  {
    id: 3,
    action: "در حال بررسی",
    actor: "واحد بهره‌برداری",
    date: "1404/03/12",
    time: "08:25",
    note: "درخواست شما در حال بررسی است.",
    tone: "warning",
    status: "underReview",
  },
  {
    id: 4,
    action: "تایید شده",
    actor: "مدیر عامل شهرک صنعتی",
    date: "1404/03/12",
    time: "14:02",
    note: "با درخواست مطرح شده موافقت شد.",
    tone: "success",
  },
  {
    id: 5,
    action: "پاسخ داده شده",
    actor: "دبیرخانه",
    date: "1404/03/13",
    time: "10:15",
    note: "پاسخ نامه برای واحد صنعتی ارسال شد.",
    tone: "accent",
    from: "دبیرخانه",
    fromName: "سمیرا کریمی",
    to: "شرکت صنعتی",
    toName: "علی رضایی",
    status: "archived",
    attachments: ATTACHMENTS.slice(1, 3),
  },
];

const LETTER_TAB_IDS: LetterTabId[] = ["draft", "sent", "inbox", "internal"];

/** «مکاتبات اداری»: the letters of the industrial town, spread over the tab strip. */
export const officeLetters: OfficeLetter[] = Array.from({ length: 19 }, (_, index) => {
  const tab = pick(LETTER_TAB_IDS, index);

  return {
    id: index,
    tab,
    sender: pick(SENDERS, index),
    receiver: pick(RECEIVERS, index),
    title: pick(TITLES, index),
    number: `0508_${String(index + 2).padStart(5, "0")}`,
    // A letter that only sits in «پیش نویس» has not been sent yet.
    status: tab === "draft" ? "draft" : pick(STATUSES, index),
    priority: pick(PRIORITIES, index),
    classification: pick(CLASSIFICATIONS, index),
    date: "1404/03/12",
    body: BODY,
    attachments: ATTACHMENTS,
    timeline: timelineOf(),
  };
});

/** The draft created from the «ایجاد نامه» dialog, before it is listed in the table. */
export function createLetter(input: {
  title: string;
  number: string;
  date: string;
  classification: LetterClassification;
  priority: LetterPriority;
  body: string;
  recipients: string[];
}): OfficeLetter {
  return {
    id: Date.now(),
    tab: "draft",
    sender: "شهرک صنعتی ایا",
    receiver: input.recipients.length ? input.recipients.join("، ") : "دبیرخانه شهرک صنعتی",
    title: input.title || "نامه بدون عنوان",
    number: input.number || "0508_00001",
    status: "draft",
    priority: input.priority,
    classification: input.classification,
    date: input.date || "1404/03/12",
    body: input.body || BODY,
    attachments: ATTACHMENTS,
    timeline: timelineOf(),
  };
}
