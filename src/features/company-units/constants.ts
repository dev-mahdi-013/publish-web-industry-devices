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
  actions: "ویرایش",
} as const;

export const unitTableColumns = [
  unitRowLabels.company,
  unitRowLabels.owner,
  unitRowLabels.phone,
  unitRowLabels.identity,
  unitRowLabels.actions,
] as const;

/** Heading and top action of the companies page. */
export const unitPageLabels = {
  title: "لیست شرکت ها",
  search: "جست و جو",
  addOrTransfer: "افزودن یا انتقال واحد صنعتی",
  empty: "موردی با این مشخصات پیدا نشد.",
} as const;

/** Buttons of each company row. */
export const unitActionLabels = {
  editInfo: "ویرایش اطلاعات",
  manageLand: "مدیریت زمین",
} as const;

export const unitDialogLabels = {
  ariaLabel: "مدیریت زمین",
  eyebrow: "مدیریت زمین",
  addLand: "افزودن زمین جدید",
  landDetails: "جزئیات زمین",
  removeLand: "حذف زمین",
  close: "بستن",
} as const;

/** Options of the usage and ownership dropdowns in the land forms. */
export const usageOptions = Object.entries(usageLabels).map(([value, label]) => ({ value, label }));

export const ownershipOptions = [
  { value: "owner", label: ownershipLabels.owner },
  { value: "tenant", label: ownershipLabels.tenant },
];

/** Texts of the «ایجاد / جستجوی واحد صنعتی» dialog. */
export const unitCreateLabels = {
  title: "ایجاد / جستجوی واحد صنعتی",
  tabSearch: "جستجوی واحد",
  tabCreate: "ایجاد واحد جدید",
  searchLabel: "جستجوی واحد صنعتی",
  companyName: "نام واحد صنعتی",
  identityNumber: "کد ملی",
  identityType: "نوع شخصیت",
  landSection: "جستجوی زمین",
  landHint: "جهت یافتن زمین، کد تفصیلی ۸ رقمی را کامل وارد کنید",
  submit: "تایید ثبت زمین",
  cancel: "لغو",
  emptySearch: "واحدی با این نام پیدا نشد",
  searchHint: "حداقل ۳ حرف از نام واحد صنعتی را وارد کنید",
  selectCompany: "ابتدا یک واحد صنعتی را انتخاب کنید",
} as const;

export const unitEditLabels = {
  title: "ویرایش واحد صنعتی",
  faName: "نام واحد صنعتی",
  enName: "نام واحد صنعتی به انگلیسی",
  identityNumber: "کد ملی",
  identityType: "نوع شخصیت",
  submit: "ثبت ویرایش",
  cancel: "لغو",
  landTitle: "ویرایش زمین",
  employees: "تعداد کارکنان",
  usage: "نوع کاربری",
  ownership: "نوع مالکیت",
} as const;
