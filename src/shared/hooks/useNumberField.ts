/** Keeps digits only, optionally limited to a maximum count. */
export function sanitizeNumberInput(value: string, maxDigits?: number) {
  const digits = value.replace(/\D/g, "");
  return maxDigits ? digits.slice(0, maxDigits) : digits;
}

/** Keeps digits and one decimal point; an input with no digit becomes empty. */
export function sanitizeDecimalInput(value: string) {
  const cleaned = value.replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  const single = dot === -1 ? cleaned : cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, "");
  return /\d/.test(single) ? single : "";
}

/** Plain digit string shown with a comma every three digits. */
export function formatNumberInput(value: string) {
  const digits = sanitizeNumberInput(value);
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

/** Decimal string shown with commas in the integer part, keeping the typed decimal point. */
export function formatDecimalInput(value: string) {
  const cleaned = sanitizeDecimalInput(value);
  if (!cleaned) return "";
  const [intPart, decPart] = cleaned.split(".");
  const grouped = intPart ? Number(intPart).toLocaleString("en-US") : "0";
  return cleaned.includes(".") ? `${grouped}.${decPart ?? ""}` : grouped;
}

/**
 * A digit-only input shown with a comma every three digits, while the form keeps the plain digits.
 * Pass the stored value and its setter, then use the returned `value` and `onChange` on the input.
 */
export function useNumberField(
  value: string,
  onChange: (digits: string) => void,
  maxDigits?: number,
) {
  return {
    value: formatNumberInput(value),
    onChange: (next: string) => onChange(sanitizeNumberInput(next, maxDigits)),
  };
}

/**
 * A decimal input shown with a comma every three digits, while the form keeps the plain value.
 * Pass the stored value and its setter, then use the returned `value` and `onChange` on the input.
 */
export function useDecimalField(value: string, onChange: (decimal: string) => void) {
  return {
    value: formatDecimalInput(value),
    onChange: (next: string) => onChange(sanitizeDecimalInput(next)),
  };
}
