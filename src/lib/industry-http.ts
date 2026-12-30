import { env } from "@/config/env";
import type { Paginated } from "@/shared/types/api";
import { createHttpClient } from "./http";

const messages: Record<string, string> = {
  "authentication error !": "نشست شما منقضی شده است، دوباره وارد شوید",
  "access denied !": "شما به این بخش دسترسی ندارید",
  "no access to this routes": "این نقش به این بخش دسترسی ندارد",
  "no access to this department": "این نقش به این بخش دسترسی ندارد",
  "no access permissions configured": "دسترسی این مأمور تنظیم نشده است",
  "agent not found by role": "مأمور در این نقش پیدا نشد",
  "town not found": "شهرک صنعتی پیدا نشد",
  "company not found": "شرکت پیدا نشد",
  "land not found": "زمین صنعتی پیدا نشد",
  "lands management locked until poll end": "مدیریت اراضی تا پایان انتخابات قفل است",
  "invoice not found": "فاکتور پیدا نشد",
  "no exit bill found with this id": "قبض خروجی با این شناسه پیدا نشد",
  "exit bill not found or you not access to it":
    "قبض خروج پیدا نشد یا به آن دسترسی ندارید",
  "this exit bill not allowed to confirmation": "امکان تایید این قبض خروج وجود ندارد",
  "this exit bill not allowed to undo confirmation":
    "امکان لغو تایید این قبض خروج وجود ندارد",
  "no safety data found for this company in land":
    "برای این شرکت در این زمین اطلاعات وضعیت ایمنی ثبت نشده است",
  "letter not found": "نامه پیدا نشد",
  "filter state not allowed here": "فیلتر وضعیت برای این بخش مجاز نیست",
  "send letters not allowed here": "نامه‌های ارسالی در این بخش مجاز نیستند",
  "draft letters not allowed here": "پیش‌نویس‌ها در این بخش مجاز نیستند",
  "sent letters not allowed here": "نامه‌های ارسالی در این بخش مجاز نیستند",
  "internal letters not allowed here": "نامه‌های داخلی در این بخش مجاز نیستند",
  "letter not found or you not access to open it": "نامه پیدا نشد یا دسترسی به آن ندارید",
  "letter not found or you not access to modify it": "نامه پیدا نشد یا اجازهٔ ویرایش آن را ندارید",
  "operation not allowed in this time": "انجام این عملیات در این زمان مجاز نیست",
  "this user already have the role": "این شخص در حال حاضر همین سمت را دارد",
  "file not found or you not access to get file in this letter":
    "فایل پیدا نشد یا دسترسی به آن ندارید",
  "draft letter does not exist or you not access to it":
    "پیش‌نویس پیدا نشد یا دسترسی به آن ندارید",
  "draft letter not found or you not access to it":
    "پیش‌نویس پیدا نشد یا دسترسی به آن ندارید",
  "english name is invalid": "نام واحد صنعتی به انگلیسی معتبر نیست",
  "must be between 4 and 50 len": "نام واحد صنعتی به انگلیسی باید بین ۴ تا ۵۰ کاراکتر باشد",
  "must be between 10 and 512 len": "توضیحات باید بین ۱۰ تا ۵۱۲ کاراکتر باشد",
  "must be between 1 and 300 len": "توضیحات باید بین ۱ تا ۳۰۰ کاراکتر باشد",
  "company already in this land": "این شرکت در این زمین ثبت شده است",
  "the national id already exists": "این شناسه ملی قبلاً ثبت شده است",
  "meter cannot be both broken and reset at the same time":
    "کنتور نمی‌تواند هم‌زمان خراب و ریست باشد",
  "this item has been updated too much": "این مورد بیش از حد ویرایش شده است",
  "this land already has an active water item for this branch size":
    "برای این زمین با این سایز انشعاب قبلاً یک کنتور آب فعال ثبت شده است",
  "you reached upload file count, try later":
    "به سقف تعداد آپلود فایل رسیده‌اید، بعداً تلاش کنید",
  "item not found": "مورد پیدا نشد",
  "cannot update this item": "امکان ویرایش این مورد وجود ندارد",
  "cannot delete this item": "امکان حذف این مورد وجود ندارد",
  "one of the garbage or waste fields must be greater than 1":
    "حداقل یکی از تعداد زباله یا نخاله باید وارد شود",
  "add garbage to this land locked until make invoices":
    "ثبت زباله برای این زمین تا صدور فاکتورها قفل است",
  "garbage waste formula not configured for this town/zone":
    "فرمول محاسبه زباله و نخاله برای این شهرک تنظیم نشده است",
  "no items found for issuing invoices": "موردی برای صدور فاکتور پیدا نشد",
  "no item found to report": "موردی برای خروجی پیدا نشد",
  "otp code not valid": "کد تایید نامعتبر است",
  "invoice date must be greater than last invoice date":
    "تاریخ صدور فاکتور باید بعد از تاریخ آخرین فاکتور باشد",
  "invoice deadline must be greater than current date": "مهلت پرداخت باید بعد از تاریخ امروز باشد",
  "formula not configured for this town/zone": "فرمول محاسبه برای این شهرک تنظیم نشده است",
  "town identity information not completed": "اطلاعات هویتی شهرک تکمیل نشده است",
  "identification details for the town have not been recorded":
    "اطلاعات هویتی شهرک ثبت نشده است",
};

/** Authorization is the session token joined to the role the user is acting as, like the commerce service. */
function translateIndustryMessage(message: string) {
  const key = message.trim().toLowerCase();
  if (messages[key]) return messages[key];
  if (key.includes("service is currently unavailable") || key.includes("tcp connect error"))
    return "سرویس در حال حاضر در دسترس نیست، چند لحظه بعد دوباره تلاش کنید";
  if (key.includes("not allowed in this time")) return "انجام این عملیات در این زمان مجاز نیست";
  if (key.includes("not access to modify")) return "نامه پیدا نشد یا اجازهٔ ویرایش آن را ندارید";
  if (key.includes("english name is invalid")) return "نام واحد صنعتی به انگلیسی معتبر نیست";
  if (key.includes("must be between 4 and 50 len"))
    return "نام واحد صنعتی به انگلیسی باید بین ۴ تا ۵۰ کاراکتر باشد";
  if (key.includes("must be between 10 and 512 len"))
    return "توضیحات باید بین ۱۰ تا ۵۱۲ کاراکتر باشد";
  if (key.includes("must be between 1 and 300 len"))
    return "توضیحات باید بین ۱ تا ۳۰۰ کاراکتر باشد";
  if (key.includes("company already in this land")) return "این شرکت در این زمین ثبت شده است";
  if (key.includes("national id already exists")) return "این شناسه ملی قبلاً ثبت شده است";
  return message;
}

export const industryHttp = createHttpClient({
  baseUrl: env.industryApiUrl,
  authorization: (token, activeRoleId) => `${token}.${activeRoleId ?? ""}`,
  unwrapEnvelope: true,
  translateMessage: translateIndustryMessage,
});

/** Fetches a file response (e.g. the rendered invoice document). */
export function industryBlob(path: string) {
  return industryHttp<Blob>(path, { responseType: "blob" });
}

type ListEnvelope<T> = {
  data: T[];
  meta?: { total_items: number; total_pages: number; current_page: number; per_page: number };
};

export type IndustryListParams = {
  page?: number;
  searchKeyword?: string;
  /** Status filter some town lists require, e.g. the water bills (`state=1|2|3`). */
  state?: number;
  /** Automation letter filters, as listed in the town docs. */
  readType?: number;
  priority?: number;
  sortBy?: number;
  /** `financial/lands/read` filters and sort order, as listed in the town docs. */
  isDebtor?: boolean;
  sort?: number;
  landId?: string;
  hasAdjustment?: boolean;
  /** `financial/waterSewage/read` and `financial/garbageWaste/read` filters. */
  branchSize?: number;
  from?: number;
  to?: number;
  hasExcessWaterUsage?: boolean;
  meterIsBroken?: boolean;
  meterIsReset?: boolean;
};

/** Fetches one page of a list endpoint and maps its rows, keeping the server pager in `meta`. */
export async function industryPage<T, R>(
  path: string,
  {
    page = 1,
    searchKeyword,
    state,
    readType,
    priority,
    sortBy,
    isDebtor,
    sort,
    landId,
    hasAdjustment,
    branchSize,
    from,
    to,
    hasExcessWaterUsage,
    meterIsBroken,
    meterIsReset,
  }: IndustryListParams,
  map: (item: T) => R,
): Promise<Paginated<R>> {
  const body = await industryHttp<ListEnvelope<T> | T[]>(path, {
    params: {
      page,
      searchKeyword: searchKeyword?.trim() || undefined,
      state,
      readType,
      priority,
      sortBy,
      isDebtor: isDebtor === undefined ? undefined : String(isDebtor),
      sort,
      landId,
      branchSize,
      from,
      to,
      hasAdjustment: hasAdjustment === undefined ? undefined : String(hasAdjustment),
      hasExcessWaterUsage:
        hasExcessWaterUsage === undefined ? undefined : String(hasExcessWaterUsage),
      meterIsBroken: meterIsBroken === undefined ? undefined : String(meterIsBroken),
      meterIsReset: meterIsReset === undefined ? undefined : String(meterIsReset),
    },
    envelope: true,
  });

  // A few routes answer with a bare array instead of `{ success, data, meta }`.
  const data = Array.isArray(body) ? body : body?.data;
  const meta = Array.isArray(body) ? undefined : body?.meta;
  const rows = Array.isArray(data) ? data : [];

  return {
    items: rows.map((item) => map(item)),
    page: meta?.current_page ?? page,
    pageSize: meta?.per_page ?? rows.length,
    total: meta?.total_items ?? rows.length,
    totalPages: Math.max(1, meta?.total_pages ?? 1),
  };
}

/** The service sends dates as epoch milliseconds, with 0 meaning "not set". */
export function fromEpoch(value: number | null | undefined) {
  return value ? new Date(value).toISOString() : null;
}
