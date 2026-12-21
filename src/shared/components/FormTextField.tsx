import { FieldError, Input, Label, TextField } from "@heroui/react";
import { cn } from "@/lib/cn";

/** Input look of the HR add-agent dialog. */
export const formInputClassName = "h-10 rounded-xl bg-(--field-muted) text-sm shadow-none";

type FormTextFieldProps = {
  label: string;
  name?: string;
  value: string;
  placeholder?: string;
  error?: string | null;
  autoFocus?: boolean;
  autoComplete?: string;
  inputMode?: "numeric" | "decimal" | "text";
  maxLength?: number;
  pattern?: string;
  ltr?: boolean;
  hideLabel?: boolean;
  readOnly?: boolean;
  className?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

/** Label, input and error message of a form field, styled like the HR add-agent dialog. */
export function FormTextField({
  label,
  name,
  value,
  placeholder,
  error,
  autoFocus,
  autoComplete,
  inputMode,
  maxLength,
  pattern,
  ltr,
  hideLabel,
  readOnly,
  className,
  onChange,
  onBlur,
}: FormTextFieldProps) {
  return (
    <TextField
      autoFocus={autoFocus}
      isInvalid={!!error}
      isReadOnly={readOnly}
      name={name ?? label}
      value={value}
      onBlur={onBlur}
      onChange={onChange}
    >
      <Label className={hideLabel ? "sr-only" : "text-sm font-medium"}>{label}</Label>
      {/* The value is bound on the input itself too: without it the field keeps the raw
          keystrokes and the formatted value the caller passes (e.g. the phone groups) never shows. */}
      <Input
        autoComplete={autoComplete}
        className={cn(formInputClassName, ltr && "input-ltr-type", className)}
        inputMode={inputMode}
        maxLength={maxLength}
        pattern={pattern}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldError>{error}</FieldError>
    </TextField>
  );
}
