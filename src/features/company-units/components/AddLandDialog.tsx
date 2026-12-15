import { Button, Modal, Spinner } from "@heroui/react";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowRightIcon } from "@solar-icons/react/linear/arrow-right";
import { FormTextField } from "@/shared/components/FormTextField";
import { SearchField } from "@/shared/components/SearchField";
import { SelectField } from "@/shared/components/SelectField";
import { findLandByCode, type FoundLand } from "../api/units.api";
import { EMPTY_VALUE, ownershipOptions, unitDialogLabels, unitEditLabels, usageOptions } from "../constants";
import type { CompanyUnitRow } from "../data";
import { useAddLandToCompany } from "../hooks/useCompanyLandMutations";

type AddLandDialogProps = {
  company: CompanyUnitRow | null;
  onOpenChange: (isOpen: boolean) => void;
};

const EMPTY_FORM = {
  landCode: "",
  employees: "0",
  usage: "1",
  ownership: "owner",
};

/** «جزئیات زمین»: finds a land by its 8-digit code, then links it to the company with its usage. */
export function AddLandDialog({ company, onOpenChange }: AddLandDialogProps) {
  const isOpen = company !== null;
  const [form, setForm] = useState(EMPTY_FORM);
  const [found, setFound] = useState<FoundLand | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const addLand = useAddLandToCompany();

  // Each opening starts from an empty form.
  useEffect(() => {
    if (isOpen) {
      setForm(EMPTY_FORM);
      setFound(null);
      setFormError(null);
    }
  }, [isOpen]);

  const lookup = useMutation({
    mutationFn: (code: string) => findLandByCode(code),
    onSuccess: (land) => {
      setFound(land);
      setFormError(null);
    },
    onError: (error) => {
      setFound(null);
      setFormError(error instanceof Error ? error.message : "زمینی با این کد پیدا نشد");
    },
  });

  // The land is looked up as soon as the 8-digit code is complete.
  useEffect(() => {
    if (!isOpen || found) return;
    const code = form.landCode.trim();
    if (code.length !== 8) return;
    lookup.mutate(code);
    // Only the typed code opens a new lookup; `found` stops it once the land is known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.landCode, isOpen, found]);

  const handleCodeChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    setForm((prev) => ({ ...prev, landCode: digits }));
    setFound(null);
    setFormError(null);
  };

  const submit = () => {
    if (!company || !found) return;
    const employees = Number(form.employees);
    if (form.employees.trim() === "" || !Number.isInteger(employees) || employees < 0) {
      setFormError("تعداد کارکنان را درست وارد کنید");
      return;
    }
    addLand.mutate(
      {
        companyId: company.id,
        landId: found.landId,
        input: {
          employeesCount: employees,
          industrialUse: Number(form.usage),
          isOwner: form.ownership === "owner",
        },
      },
      { onSuccess: () => onOpenChange(false) },
    );
  };

  const isBusy = lookup.isPending || addLand.isPending;

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => {
        if (!open) onOpenChange(false);
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label={unitDialogLabels.landDetails}
          className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto rounded-[26px] bg-(--dash-track) p-4 sm:max-w-[705px] sm:p-9"
          dir="rtl"
        >
          <Modal.CloseTrigger
            aria-label={unitDialogLabels.close}
            className="start-auto end-4 top-4 flex size-9 min-h-0 min-w-0 items-center justify-center rounded-full bg-(--icon-button) p-0 text-(--dash-close-icon) hover:bg-(--icon-button-hover) sm:end-10 sm:top-6"
          >
            <ArrowRightIcon className="size-4 rotate-180" />
          </Modal.CloseTrigger>

          <Modal.Body className="flex flex-col gap-5 p-0 text-start sm:gap-8" dir="rtl">
            <span className="flex items-center gap-2 pe-10 text-sm leading-none font-medium text-(--dash-eyebrow)">
              <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
              {unitDialogLabels.landDetails}
            </span>

            <div className="flex flex-col gap-5 rounded-[20px] bg-white p-4 sm:gap-7 sm:px-14 sm:py-8">
              <div className="flex flex-col gap-3">
                <SearchField
                  className="mx-auto w-full max-w-[255px]"
                  isCompactText
                  isMuted
                  placeholder="کد تفصیلی"
                  value={form.landCode}
                  onChange={handleCodeChange}
                />
                <p className="text-center text-caption text-(--dash-muted)">
                  جهت یافتن زمین، کد تفصیلی ۸ رقمی را کامل وارد کنید
                </p>
                {lookup.isPending && (
                  <div className="flex items-center justify-center gap-2 py-1 text-caption text-(--dash-muted)">
                    <Spinner size="sm" />
                    در حال جستجو...
                  </div>
                )}
                {formError && !found && !lookup.isPending && (
                  <p className="text-center text-caption text-(--dash-danger)">{formError}</p>
                )}
              </div>

              {found && (
                <>
                  <div className="grid grid-cols-1 gap-2 rounded-[16px] bg-(--dash-track) py-4 sm:grid-cols-2 sm:gap-0 sm:py-6">
                    <span className="flex items-center justify-center gap-2">
                      <span className="text-caption text-(--dash-muted)">کد تفصیلی</span>
                      <span className="text-sm font-medium text-(--dash-ink)" dir="ltr">
                        {found.codeId}
                      </span>
                    </span>
                    <span className="flex items-center justify-center gap-2 sm:border-e sm:border-white">
                      <span className="text-caption text-(--dash-muted)">متراژ زمین</span>
                      <span className="text-sm font-medium text-(--dash-ink)">
                        {found.meterage !== null
                          ? `${found.meterage.toLocaleString("en-US")} متر`
                          : EMPTY_VALUE}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-medium text-foreground">{unitEditLabels.usage}</span>
                      <SelectField
                        className="text-foreground"
                        label={unitEditLabels.usage}
                        options={usageOptions}
                        value={form.usage}
                        onChange={(value) => setForm((prev) => ({ ...prev, usage: value }))}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-medium text-foreground">{unitEditLabels.ownership}</span>
                      <SelectField
                        className="text-foreground"
                        label={unitEditLabels.ownership}
                        options={ownershipOptions}
                        value={form.ownership}
                        onChange={(value) => setForm((prev) => ({ ...prev, ownership: value }))}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className={found ? "grid grid-cols-1 items-end gap-4 sm:grid-cols-2 sm:gap-6" : "flex justify-center"}>
                {found && (
                  <FormTextField
                    error={formError && found ? formError : null}
                    inputMode="numeric"
                    label={unitEditLabels.employees}
                    value={form.employees}
                    onChange={(value) =>
                      setForm((prev) => ({ ...prev, employees: value.replace(/\D/g, "") }))
                    }
                  />
                )}

                <div className="flex items-center gap-3">
                  <Button
                    className=" flex-1 rounded-full px-6 text-sm"
                    isDisabled={!found || isBusy}
                    isPending={addLand.isPending}
                    onPress={submit}
                  >
                    تایید
                  </Button>
                  <Button
                    className="flex-1 rounded-full px-6 text-sm"
                    variant="secondary"
                    onPress={() => onOpenChange(false)}
                  >
                    {unitEditLabels.cancel}
                  </Button>
                </div>
              </div>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
