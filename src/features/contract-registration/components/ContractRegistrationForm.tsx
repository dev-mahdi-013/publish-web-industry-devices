import { Button } from "@heroui/react";
import { useState } from "react";
import { FormTextField } from "@/shared/components/FormTextField";
import { SectionHeading } from "@/shared/components/SectionHeading";
import { sanitizeNumberInput, useDecimalField } from "@/shared/hooks/useNumberField";
import type { ContractForm } from "../data";

type ContractRegistrationFormProps = {
  form: ContractForm;
  /** Name of the town chosen in the radio list. */
  townName: string;
  /** Saves the form; true while the request is in flight to stop a second submit. */
  isSubmitting?: boolean;
  onChange: (field: keyof ContractForm, value: string) => void;
  /** Called only when every field is valid; the page clears the form after it. */
  onSubmit: () => void;
};

type ContractField = keyof ContractForm;

const EMPTY_TOUCHED: Record<ContractField, boolean> = {
  townId: false,
  detailCode: false,
  area: false,
};

/** Same rule as the add-agent dialog: a message per field, empty when the field is valid. */
function validateContract(form: ContractForm): Record<ContractField, string | null> {
  const area = form.area.trim();
  const detailCode = form.detailCode.trim();
  return {
    townId: form.townId ? null : "شهرک صنعتی را انتخاب کنید",
    detailCode: !detailCode
      ? "کد تفصیلی را وارد کنید"
      : !/^\d{8}$/.test(detailCode)
        ? "کد تفصیلی باید ۸ رقم باشد"
        : null,
    area: !area
      ? "متراژ را وارد کنید"
      : !/^\d+(\.\d*)?$/.test(area)
        ? "متراژ باید فقط عدد باشد"
        : null,
  };
}

/** Left-hand card of the design: the form that registers a new contract. */
export function ContractRegistrationForm({
  form,
  townName,
  isSubmitting = false,
  onChange,
  onSubmit,
}: ContractRegistrationFormProps) {
  const [touched, setTouched] = useState(EMPTY_TOUCHED);
  const errors = validateContract(form);
  const detailCodeField = {
    value: form.detailCode,
    onChange: (value: string) => onChange("detailCode", sanitizeNumberInput(value, 8)),
  };
  const areaField = useDecimalField(form.area, (value) => onChange("area", value));
  // Errors only appear after a field is left or after a failed submit, as in the add-agent dialog.
  const errorOf = (field: ContractField) => (touched[field] ? errors[field] : null);

  const markTouched = (field: ContractField) => setTouched((prev) => ({ ...prev, [field]: true }));

  return (
    <form
      className="flex flex-col gap-6 rounded-[20px] border border-[#EFEFF0] p-4 pt-6 xl:ms-4 xl:min-h-[431px] xl:self-start xl:p-6 xl:pt-8"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTouched({ townId: true, detailCode: true, area: true });
        if (Object.values(errors).some(Boolean)) return;
        setTouched(EMPTY_TOUCHED);
        onSubmit();
      }}
    >
      <SectionHeading className="text-[#000]">ثبت قرارداد جدید</SectionHeading>

        <div className="flex flex-col gap-7">
          <FormTextField
            error={errorOf("townId")}
            label="شهرک صنعتی"
            className="!h-9"
            name="town"
            readOnly
            value={townName}
            onBlur={() => markTouched("townId")}
            onChange={() => undefined}
          />
          <FormTextField
            error={errorOf("detailCode")}
            ltr
            inputMode="numeric"
            label="کد تفصیلی"
            className="!h-9"
            name="detailCode"
            value={detailCodeField.value}
            onBlur={() => markTouched("detailCode")}
            onChange={detailCodeField.onChange}
          />
          <FormTextField
            error={errorOf("area")}
            inputMode="decimal"
            ltr
            label="متراژ"
            className="!h-9"
            name="area"
            value={areaField.value}
            onBlur={() => markTouched("area")}
            onChange={areaField.onChange}
          />
        </div>

      <Button
        className="!rounded-full w-full mt-2 shrink-0 rounded-xl bg-(--dash-action) text-label text-white"
        isDisabled={isSubmitting}
        isPending={isSubmitting}
        type="submit"
      >
        ثبت قرارداد
      </Button>
    </form>
  );
}
