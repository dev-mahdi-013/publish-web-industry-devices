import { formatPhoneInput, sanitizePhoneInput } from "@/lib/phone";

/**
 * A phone input as the «XXXX XXX XXXX» groups of the design, while the form keeps the plain digits.
 * Pass the stored value and its setter, then use the returned `value` and `onChange` on the input.
 */
export function usePhoneField(value: string, onChange: (digits: string) => void) {
  return {
    value: formatPhoneInput(value),
    onChange: (next: string) => onChange(sanitizePhoneInput(next)),
  };
}
