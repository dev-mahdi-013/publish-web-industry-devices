/** Persian labels shown on the industrial units page and its details dialog. */

/** Shown for every field that has no value in the API. */
export const EMPTY_VALUE = "---";

export const unitStatusLabels = {
  active: "فعال",
  inactive: "غیرفعال",
} as const;

export const ownershipLabels = {
  owner: "مالک",
  tenant: "مستاجر",
} as const;

export const identityLabels = {
  legal: "حقوقی",
  real: "حقیقی",
} as const;

/** `industrialUse` of the company: the service sends 1..4. */
export const usageLabels: Record<number, string> = {
  1: "کارخانه",
  2: "انبار و لجستیک",
  3: "کارگاهی",
  4: "خدماتی",
};

export const unitFieldLabels = {
  town: "شهرک صنعتی",
  landCode: "کد تفصیلی",
  meterage: "متراژ",
  employees: "تعداد کارکنان",
  ownership: "نوع مالکیت",
  usage: "نوع کاربری",
  phone: "تلفن",
  postalCode: "کد پستی",
  address: "آدرس",
} as const;

export const unitSuffixes = {
  meterage: "مترمربع",
  employees: "نفر",
} as const;

export const unitRowLabels = {
  company: "نام",
  owner: "مالک/مدیر",
  phone: "شماره تماس مالک/مدیر",
  identity: "اطلاعات هویتی",
} as const;

export const unitTableColumns = [
  unitRowLabels.company,
  unitRowLabels.owner,
  unitRowLabels.phone,
  unitRowLabels.identity,
  "تعداد زمین",
] as const;

export const unitDialogLabels = {
  ariaLabel: "جزئیات واحدهای صنعتی",
  eyebrow: "جزئیات واحدهای صنعتی",
  close: "بستن",
} as const;
