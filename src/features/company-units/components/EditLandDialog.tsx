import { Button, Modal } from "@heroui/react";
import { useEffect, useState } from "react";
import { FormTextField } from "@/shared/components/FormTextField";
import { SelectField } from "@/shared/components/SelectField";
import { ownershipOptions, unitEditLabels, usageOptions } from "../constants";
import type { CompanyUnit, CompanyUnitRow } from "../data";
import { useUpdateCompanyLand } from "../hooks/useCompanyEditMutations";

type EditLandDialogProps = {
  company: CompanyUnitRow | null;
  unit: CompanyUnit | null;
  onOpenChange: (isOpen: boolean) => void;
};

type LandForm = { employees: string; usage: string; ownership: string };

function formOf(unit: CompanyUnit): LandForm {
  return {
    employees: unit.employeesCount === null ? "" : String(unit.employeesCount),
    usage: unit.usageCode === null ? "1" : String(unit.usageCode),
    ownership: unit.isOwner === false ? "tenant" : "owner",
  };
}

/** «ویرایش زمین»: employees, usage and ownership of one land of the company. */
export function EditLandDialog({ company, unit, onOpenChange }: EditLandDialogProps) {
  const isOpen = company !== null && unit !== null;
  const [form, setForm] = useState<LandForm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState({ employees: false });
  const [isClosing, setIsClosing] = useState(false);
  const update = useUpdateCompanyLand();

  const close = () => {
    setIsClosing(true);
    onOpenChange(false);
  };

  // Every opening starts from the land's stored values.
  useEffect(() => {
    if (isOpen && unit) {
      setIsClosing(false);
      setForm(formOf(unit));
      setError(null);
      setTouched({ employees: false });
    }
  }, [isOpen, unit]);

  const employeesInvalid =
    form !== null &&
    (form.employees.trim() === "" ||
      !Number.isInteger(Number(form.employees)) ||
      Number(form.employees) < 0);
  // Validation errors stay hidden while the modal is closing.
  const employeesError =
    isOpen && !isClosing && touched.employees && employeesInvalid
      ? "تعداد کارکنان را درست وارد کنید"
      : null;

  const submit = () => {
    if (!company || !unit || !form) return;
    if (employeesInvalid) {
      setTouched({ employees: true });
      return;
    }
    const employees = Number(form.employees);
    setError(null);
    update.mutate(
      {
        companyId: company.id,
        landItemId: unit.landItemId,
        input: {
          employeesCount: employees,
          industrialUse: Number(form.usage),
          isOwner: form.ownership === "owner",
        },
      },
      { onSuccess: () => close() },
    );
  };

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
          aria-label={unitEditLabels.landTitle}
          className="w-full max-w-[calc(100vw-2rem)] rounded-[26px] bg-(--dash-track) p-6 sm:max-w-[440px]"
        >
          <Modal.CloseTrigger className="start-auto end-5 top-5" />

          <Modal.Body className="mt-3 flex flex-col gap-5 text-start">
            <span className="flex items-center gap-2 text-sm leading-none font-medium text-(--dash-eyebrow) mb-2">
              <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
              {unitEditLabels.landTitle}
            </span>

            {form && (
              <>
                <FormTextField
                  autoComplete="off"
                  error={employeesError}
                  inputMode="numeric"
                  label={unitEditLabels.employees}
                  name="employees"
                  pattern="[0-9]*"
                  placeholder={unitEditLabels.employees}
                  value={form.employees}
                  onBlur={() => setTouched({ employees: true })}
                  onChange={(value) => setForm({ ...form, employees: value.replace(/\D/g, "") })}
                />
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-foreground">{unitEditLabels.usage}</span>
                  <SelectField
                    label={unitEditLabels.usage}
                    options={usageOptions}
                    value={form.usage}
                    onChange={(value) => setForm({ ...form, usage: value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-foreground">{unitEditLabels.ownership}</span>
                  <SelectField
                    label={unitEditLabels.ownership}
                    options={ownershipOptions}
                    value={form.ownership}
                    onChange={(value) => setForm({ ...form, ownership: value })}
                  />
                </div>
              </>
            )}

            {error && <p className="text-xs text-(--dash-danger)">{error}</p>}
          </Modal.Body>

          <Modal.Footer className="mt-7 flex w-full gap-3 p-0">
            <Button className=" flex-1 " isPending={update.isPending} onPress={submit}>
              {unitEditLabels.submit}
            </Button>
            <Button className=" flex-1 " variant="secondary" onPress={close}>
              {unitEditLabels.cancel}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
