/** Keeps digits only, optionally limited to a maximum count. */
export function sanitizeNumberInput(value: string, maxDigits?: number) {
  const digits = value.replace(/\D/g, "");
  return maxDigits ? digits.slice(0, maxDigits) : digits;
}

/** Plain digit string shown with a comma every three digits. */
export function formatNumberInput(value: string) {
  const digits = sanitizeNumberInput(value);
  return digits ? Number(digits).toLocaleString("en-US") : "";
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
