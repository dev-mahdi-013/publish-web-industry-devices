import { BILL_PAGE_SIZE } from "@/features/fee/data";
import type { StatusTone } from "@/shared/components/StatusChip";
import type { PlateValue } from "./components/PlateBadge";
export type { PlateValue };

export const EXIT_BILL_PAGE_SIZE = BILL_PAGE_SIZE;

export const guardExitBillTabs = [
  { id: "pending", label: "در انتظار تایید" },
  { id: "accepted", label: "تایید شده‌ها" },
] as const;

export type GuardExitBillTab = (typeof guardExitBillTabs)[number]["id"];

/** `carModel` codes of an exit bill. */
export const carModelLabels: Record<number, string> = {
  // سواری و شخصی
  0x01: "خودرو سواری",
  0x02: "وانت",
  0x03: "ون",
  0x04: "مینی‌بوس",
  0x05: "اتوبوس",

  // باربری سبک و سنگین
  0x10: "وانت بار سبک",
  0x11: "کامیونت",
  0x12: "کامیون دو محور",
  0x13: "کامیون سه محور",
  0x14: "کامیون کشنده (تریلی)",
  0x15: "تریلر کفی",
  0x16: "تریلر یخچال‌دار",
  0x17: "تانکر",
  0x18: "کامیون کمپرسی",

  // ماشین‌آلات سنگین
  0x20: "لودر",
  0x21: "بیل مکانیکی",
  0x22: "گریدر",
  0x23: "بولدوزر",
  0x24: "جرثقیل متحرک",
  0x25: "لیفتراک",
  0x26: "ماشین حمل ضایعات",

  // موتور و کوچک
  0x30: "موتورسیکلت",
  0x31: "سه‌چرخه باری",
  0x32: "چهارچرخ (ATV)",

  // وسایل خاص
  0x40: "خودرو آتش‌نشانی",
  0x41: "آمبولانس",
  0x42: "خودرو پلیس",
  0x43: "تراکتور",
  0x44: "ماشین خدمات شهری",
};

/** `cargo` codes of an exit bill. */
export const cargoLabels: Record<number, string> = {
  // مواد اولیه
  0x10: "مواد اولیه - فولاد",
  0x11: "مواد اولیه - آلومینیوم",
  0x12: "مواد اولیه - مس",
  0x13: "مواد اولیه - برنج",
  0x14: "مواد اولیه - چوب",
  0x15: "مواد اولیه - مواد پلیمری (گرانول و ...)",
  0x16: "مواد اولیه - لاستیک خام",
  0x17: "مواد اولیه - شیشه",
  0x18: "مواد اولیه - الیاف و پارچه",
  0x19: "مواد اولیه - کاغذ و مقوا",
  0x1a: "مواد اولیه - روغن پایه صنعتی",
  0x1b: "مواد اولیه - رنگ و رزین",

  // محصول نهایی
  0x20: "محصول نهایی - قطعات خودرو",
  0x21: "محصول نهایی - لوازم خانگی",
  0x22: "محصول نهایی - تجهیزات صنعتی",
  0x23: "محصول نهایی - مبلمان",
  0x24: "محصول نهایی - لوازم الکترونیکی",
  0x25: "محصول نهایی - پوشاک",
  0x26: "محصول نهایی - محصولات پلاستیکی",
  0x27: "محصول نهایی - محصولات فلزی",
  0x28: "محصول نهایی - محصولات شیشه‌ای",
  0x29: "محصول نهایی - مواد غذایی بسته‌بندی شده",

  // ضایعات
  0x30: "ضایعات - فلزی",
  0x31: "ضایعات - آلومینیوم",
  0x32: "ضایعات - مس",
  0x33: "ضایعات - پلاستیکی",
  0x34: "ضایعات - لاستیک",
  0x35: "ضایعات - کاغذی",
  0x36: "ضایعات - شیشه‌ای",
  0x37: "ضایعات - چوبی",
  0x38: "ضایعات - پارچه و الیاف",
  0x39: "ضایعات - ترکیبی",

  // مواد شیمیایی و خطرناک
  0x40: "مواد شیمیایی - مایع",
  0x41: "مواد شیمیایی - روغن صنعتی",
  0x42: "مواد شیمیایی - گاز",
  0x43: "مواد شیمیایی - پودر",
  0x44: "مواد شیمیایی - اسید",
  0x45: "مواد شیمیایی - بازها (قلیا)",
  0x46: "مواد خطرناک - پسماند صنعتی",
  0x47: "مواد شیمیایی - مایع قابل اشتعال",
  0x48: "مواد شیمیایی - مواد سمی",

  // محموله خاص
  0x50: "محموله خاص - دام و طیور",
  0x51: "محموله خاص - محصولات کشاورزی",
  0x52: "محموله خاص - مصالح ساختمانی",
  0x53: "محموله خاص - کمک‌های امدادی",
  0x54: "محموله خاص - زنجیره سرد (گوشت، لبنیات)",
  0x55: "محموله خاص - وسایل شخصی",
  0x56: "محموله خاص - تجهیزات نمایشگاهی",
  0x57: "محموله خاص - بار فوق‌العاده بزرگ",
  0x5f: "سایر",
};

export type ExitBillRow = {
  id: number;
  /** The server id of the bill, used to read its details. */
  apiId: string;
  /** شماره اشتراک of the issuer. */
  subscription: string;
  issuer: string;
  plate: PlateValue;
  vehicleType: string;
  loadType: string;
  loadDescription: string;
  date: string;
  time: string;
  /** Raw epoch values the «وضعیت» is derived from. */
  createdDate?: number;
  acceptedDate?: number;
  driverName: string;
  driverPhone: string;
  approvedBy: string;
  status: { label: string; tone: StatusTone };
};

/** The three possible states of an exit bill, derived from its created and accepted dates. */
export type ExitBillStatusKey = "awaitingExit" | "approved" | "expired";

export const exitBillStatusLabels: Record<ExitBillStatusKey, { label: string; tone: StatusTone }> = {
  awaitingExit: { label: "در انتظار خروج", tone: "warning" },
  approved: { label: "تایید شده", tone: "success" },
  expired: { label: "منقضی شده", tone: "danger" },
};

const EXIT_BILL_VALIDITY_MS = 24 * 60 * 60 * 1000;

/**
 * «وضعیت» of an exit bill, shared by the table, the mobile card and the details dialog:
 * - acceptedDate ≠ 0 → approved
 * - acceptedDate = 0 and created less than 24 hours ago → awaiting exit
 * - acceptedDate = 0 and created more than 24 hours ago → expired
 */
export function exitBillStatusOf(
  createdDate?: number,
  acceptedDate?: number,
): { label: string; tone: StatusTone } {
  const accepted = Number(acceptedDate ?? 0);
  if (Number.isFinite(accepted) && accepted !== 0) return exitBillStatusLabels.approved;

  const created = Number(createdDate ?? 0);
  const within24h =
    Number.isFinite(created) && created !== 0 && Date.now() - created < EXIT_BILL_VALIDITY_MS;

  return within24h ? exitBillStatusLabels.awaitingExit : exitBillStatusLabels.expired;
}
