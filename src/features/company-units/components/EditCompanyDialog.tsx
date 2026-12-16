import { Button, Modal, Radio, RadioGroup } from "@heroui/react";
import { useEffect, useState } from "react";
import { FormTextField } from "@/shared/components/FormTextField";
import { EMPTY_VALUE, identityLabels, unitEditLabels } from "../constants";
import type { CompanyUnitRow } from "../data";
import { useUpdateCompany } from "../hooks/useCompanyEditMutations";

type IdentityKind = "Real" | "Legal";

type CompanyForm = {
  faName: string;
  enName: string;
  identity: IdentityKind;
  identityNumber: string;
};

type EditCompanyDialogProps = {
  company: CompanyUnitRow | null;
  onOpenChange: (isOpen: boolean) => void;
};

const EMPTY_TOUCHED = { faName: false, enName: false, identityNumber: false };

/** English name must be 4..50 characters of Latin letters, digits, spaces or common punctuation. */
const EN_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 &.,'()/+-]*$/;

function enNameErrorOf(value: string) {
  const trimmed = value.trim();
  if (trimmed === "") return "نام واحد صنعتی به انگلیسی را وارد کنید";
  if (trimmed.length < 4 || trimmed.length > 50)
    return "نام واحد صنعتی به انگلیسی باید بین ۴ تا ۵۰ کاراکتر باشد";
  if (!EN_NAME_PATTERN.test(trimmed)) return "نام واحد صنعتی به انگلیسی معتبر نیست";
  return null;
}

function formOf(company: CompanyUnitRow): CompanyForm {
  return {
    faName: company.nameFa,
    enName: company.nameEn,
    identity: company.identity === identityLabels.legal ? "Legal" : "Real",
    identityNumber: company.identityNumber === EMPTY_VALUE ? "" : company.identityNumber,
  };
}

/** «ویرایش واحد صنعتی»: names, identity type and identity code of one company. */
export function EditCompanyDialog({ company, onOpenChange }: EditCompanyDialogProps) {
  const isOpen = company !== null;
  const [form, setForm] = useState<CompanyForm | null>(null);
  const [touched, setTouched] = useState(EMPTY_TOUCHED);
  const update = useUpdateCompany();

  // Every opening starts from the company's stored values.
  useEffect(() => {
    if (company) {
      setForm(formOf(company));
      setTouched(EMPTY_TOUCHED);
    }
    // Only the company id opens a new form; a refresh of the same company keeps what is typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company?.id]);

  const faNameError =
    isOpen && form && touched.faName && form.faName.trim() === ""
      ? "نام واحد صنعتی را وارد کنید"
      : null;
  // The code is «شناسه ملی» for a legal person and «کد ملی» for a real person.
  const identityNumberLabel =
    form?.identity === "Legal" ? "شناسه ملی" : unitEditLabels.identityNumber;
  const enNameError = isOpen && form && touched.enName ? enNameErrorOf(form.enName) : null;
  const identityNumberError =
    isOpen && form && touched.identityNumber && !/^\d+$/.test(form.identityNumber.trim())
      ? `${identityNumberLabel} را درست وارد کنید`
      : null;

  const close = () => {
    setTouched(EMPTY_TOUCHED);
    onOpenChange(false);
  };

  const submit = () => {
    if (!company || !form) return;
    if (
      form.faName.trim() === "" ||
      enNameErrorOf(form.enName) !== null ||
      !/^\d+$/.test(form.identityNumber.trim())
    ) {
      setTouched({ faName: true, enName: true, identityNumber: true });
      return;
    }
    update.mutate(
      {
        companyId: company.id,
        input: {
          faName: form.faName.trim(),
          enName: form.enName.trim(),
          identity: form.identity,
          identityNumber: form.identityNumber.trim(),
        },
      },
      { onSuccess: () => close() },
    );
  };

  const radioContentClassName = "flex flex-row items-center gap-2 text-sm text-(--dash-ink)";

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label={unitEditLabels.title}
          className="max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[26px] bg-white p-5 sm:max-w-[470px] sm:p-7"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-4 top-4" />

          <Modal.Body className="mt-3 flex flex-col gap-4 py-2 text-start sm:gap-6">
            <span className="mb-1 flex items-center gap-2 text-sm leading-none font-medium text-(--dash-eyebrow)">
              <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
              {unitEditLabels.title}
            </span>

            {form && (
              <>
                <FormTextField
                  error={faNameError}
                  label={unitEditLabels.faName}
                  name="faName"
                  placeholder={unitEditLabels.faName}
                  value={form.faName}
                  onBlur={() => setTouched((prev) => ({ ...prev, faName: true }))}
                  onChange={(value) => setForm({ ...form, faName: value })}
                />

                <FormTextField
                  error={enNameError}
                  label={unitEditLabels.enName}
                  ltr
                  name="enName"
                  placeholder={unitEditLabels.enName}
                  value={form.enName}
                  onBlur={() => setTouched((prev) => ({ ...prev, enName: true }))}
                  onChange={(value) => setForm({ ...form, enName: value })}
                />

                <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 sm:gap-5">
                  <RadioGroup
                    aria-label={unitEditLabels.identityType}
                    className="flex min-h-10 flex-row items-center justify-center gap-6 [&_[data-slot=radio]]:mt-0!"
                    value={form.identity}
                    onChange={(value) => setForm({ ...form, identity: value as IdentityKind })}
                  >
                    <Radio value="Real">
                      <Radio.Content className={radioContentClassName}>
                        <Radio.Control className="[--field-background:var(--dash-radio-bg)]">
                          <Radio.Indicator />
                        </Radio.Control>
                        <span>{identityLabels.real}</span>
                      </Radio.Content>
                    </Radio>
                    <Radio value="Legal">
                      <Radio.Content className={radioContentClassName}>
                        <Radio.Control className="[--field-background:var(--dash-radio-bg)]">
                          <Radio.Indicator />
                        </Radio.Control>
                        <span>{identityLabels.legal}</span>
                      </Radio.Content>
                    </Radio>
                  </RadioGroup>

                  <FormTextField
                    error={identityNumberError}
                    inputMode="numeric"
                    label={identityNumberLabel}
                    ltr
                    name="identityNumber"
                    placeholder={identityNumberLabel}
                    value={form.identityNumber}
                    onBlur={() => setTouched((prev) => ({ ...prev, identityNumber: true }))}
                    onChange={(value) =>
                      setForm({ ...form, identityNumber: value.replace(/\D/g, "") })
                    }
                  />
                </div>
              </>
            )}
          </Modal.Body>

          <Modal.Footer className="mt-9 p-0">
            <div className="grid w-full grid-cols-2 gap-5">
              <Button
                className="w-full text-sm"
                isPending={update.isPending}
                onPress={submit}
              >
                {unitEditLabels.submit}
              </Button>
              <Button
                className="w-full  text-sm"
                variant="secondary"
                onPress={close}
              >
                {unitEditLabels.cancel}
              </Button>
            </div>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
