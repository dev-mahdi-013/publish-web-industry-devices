import { toEnglishDigits } from "@/lib/digits";

const IRAN_MOBILE_REGEX = /^09\d{9}$/;

export function sanitizePhoneInput(value: string) {
  return toEnglishDigits(value).replace(/\D/g, "");
}

const PHONE_GROUP_SIZES = [4, 3, 4];
const PHONE_DIGITS_LENGTH = PHONE_GROUP_SIZES.reduce((total, size) => total + size, 0);

/** The digits of a phone as the «XXXX XXX XXXX» groups the form inputs show. */
export function formatPhoneInput(value: string) {
  const digits = sanitizePhoneInput(value).slice(0, PHONE_DIGITS_LENGTH);
  const groups: string[] = [];
  let start = 0;

  for (const size of PHONE_GROUP_SIZES) {
    if (start >= digits.length) break;
    groups.push(digits.slice(start, start + size));
    start += size;
  }

  // An en space (\u2002) is wide enough to stay visible in the Peyda font, where a
  // regular space is only ~2px and the groups look glued together.
  return groups.join("\u2002");
}

export function normalizePhone(value: string) {
  const digits = sanitizePhoneInput(value);
  if (digits.startsWith("98")) return `0${digits.slice(2)}`;
  if (digits.startsWith("9")) return `0${digits}`;
  return digits;
}

export function isValidPhone(value: string) {
  return IRAN_MOBILE_REGEX.test(normalizePhone(value));
}
