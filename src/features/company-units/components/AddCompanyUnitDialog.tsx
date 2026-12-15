import { Button, Checkbox, Modal, Radio, RadioGroup, Spinner } from "@heroui/react";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/cn";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { FormTextField } from "@/shared/components/FormTextField";
import { SearchField } from "@/shared/components/SearchField";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { SelectField } from "@/shared/components/SelectField";
import { findLandByCode, type FoundLand } from "../api/units.api";
import {
  EMPTY_VALUE,
  identityLabels,
  ownershipOptions,
  unitDialogLabels,
  unitCreateLabels,
  unitEditLabels,
  usageOptions,
} from "../constants";
import { useAddCompanyUnit } from "../hooks/useCompanyLandMutations";
import { useCompanySearch } from "../hooks/useCompanyUnits";

type IdentityKind = "Real" | "Legal";
type AddMode = "search" | "create";

type SelectedCompany = { id: string; name: string; identityNumber: string };

type AddCompanyUnitDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

const TABS = [
  { id: "create", label: unitCreateLabels.tabCreate },
  { id: "search", label: unitCreateLabels.tabSearch },
] as const;

const EMPTY_FORM = {
  query: "",
  faName: "",
  identity: "Real" as IdentityKind,
  identityNumber: "",
  landCode: "",
  employees: "0",
  usage: "1",
  ownership: "owner",
};

/** «ایجاد / جستجوی واحد صنعتی»: picks an existing company or creates one, then links a land to it. */
export function AddCompanyUnitDialog({ isOpen, onOpenChange }: AddCompanyUnitDialogProps) {
  const [mode, setMode] = useState<AddMode>("search");
  const [form, setForm] = useState(EMPTY_FORM);
  const [selected, setSelected] = useState<SelectedCompany | null>(null);
  const [found, setFound] = useState<FoundLand | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [touched, setTouched] = useState({ faName: false, identityNumber: false, employees: false });
  const [isClosing, setIsClosing] = useState(false);
  const addUnit = useAddCompanyUnit();

  const close = () => {
    setIsClosing(true);
    onOpenChange(false);
  };

  // Each opening starts from an empty search form.
  useEffect(() => {
    if (isOpen) {
      setIsClosing(false);
      setMode("search");
      setForm(EMPTY_FORM);
      setSelected(null);
      setFound(null);
      setFormError(null);
      setTouched({ faName: false, identityNumber: false, employees: false });
    }
  }, [isOpen]);

  const trimmedQuery = form.query.trim();
  const delayedQuery = useDebouncedValue(trimmedQuery);
  const searchKeyword = trimmedQuery === "" ? "" : delayedQuery;
  const companySearch = useCompanySearch(mode === "search" ? searchKeyword : "");

  const results = searchKeyword.trim().length >= 3 ? (companySearch.data?.items ?? []) : [];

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

  // Validation errors only appear after a field is blurred or after a failed submit,
  // and stay hidden while the modal is closing so the exit animation never flashes them.
  const showErrors = isOpen && !isClosing;
  const faNameError =
    showErrors && touched.faName && form.faName.trim() === "" ? "نام واحد صنعتی را وارد کنید" : null;
  const identityNumberError =
    showErrors && touched.identityNumber && !/^\d+$/.test(form.identityNumber.trim())
      ? "کد ملی را درست وارد کنید"
      : null;
  const employeesError =
    showErrors &&
    touched.employees &&
    (form.employees.trim() === "" || !Number.isInteger(Number(form.employees)) || Number(form.employees) < 0)
      ? "تعداد کارکنان را درست وارد کنید"
      : null;

  const submit = () => {
    if (!found) return;

    if (mode === "create" && (form.faName.trim() === "" || !/^\d+$/.test(form.identityNumber.trim()))) {
      setTouched((prev) => ({ ...prev, faName: true, identityNumber: true }));
      return;
    }
    if (mode === "search" && !selected) {
      setFormError(unitCreateLabels.selectCompany);
      return;
    }
    if (
      form.employees.trim() === "" ||
      !Number.isInteger(Number(form.employees)) ||
      Number(form.employees) < 0
    ) {
      setTouched((prev) => ({ ...prev, employees: true }));
      return;
    }

    addUnit.mutate(
      {
        company:
          mode === "search"
            ? { mode: "existing", companyId: selected!.id }
            : {
                mode: "create",
                faName: form.faName.trim(),
                identity: form.identity,
                identityNumber: form.identityNumber.trim(),
              },
        landId: found.landId,
        input: {
          employeesCount: Number(form.employees),
          industrialUse: Number(form.usage),
          isOwner: form.ownership === "owner",
        },
      },
      { onSuccess: () => close() },
    );
  };

  const isBusy = lookup.isPending || addUnit.isPending;
  const radioContentClassName = "flex flex-row items-center gap-2 text-sm text-[#18181B]";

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
          aria-label={unitCreateLabels.title}
          className="max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[26px] bg-white p-5 sm:max-w-[506px] sm:p-8"
        >
          <Modal.CloseTrigger aria-label={unitDialogLabels.close} className="start-auto end-5 top-5" />

          <Modal.Body className="mt-3 flex flex-col gap-4 py-2 text-start sm:gap-5">
            <div className="flex items-center gap-3 pe-10">
              <span className="flex items-center gap-2 text-sm leading-none font-medium text-(--dash-eyebrow)">
                <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
                {unitCreateLabels.title}
              </span>
              <span className="h-0.5 flex-1 bg-(--dash-eyebrow)" />
            </div>

            <SegmentedTabs
              items={TABS}
              value={mode}
              onChange={(next) => {
                setMode(next);
                setFormError(null);
                setTouched({ faName: false, identityNumber: false, employees: false });
              }}
            />

            {mode === "search" ? (
              <div className="flex flex-col gap-5">
                <FormTextField
                  key="search-query"
                  label={unitCreateLabels.searchLabel}
                  placeholder={unitCreateLabels.searchLabel}
                  value={form.query}
                  onChange={(value) => {
                    setForm((prev) => ({ ...prev, query: value }));
                    setSelected(null);
                    setFormError(null);
                  }}
                />

                {trimmedQuery.length > 0 && trimmedQuery.length < 3 ? (
                  <p className="text-caption text-(--dash-muted)">{unitCreateLabels.searchHint}</p>
                ) : searchKeyword.trim().length >= 3 && companySearch.isFetching ? (
                  <div className="flex items-center justify-center gap-2 py-2 text-caption text-(--dash-muted)">
                    <Spinner size="sm" />
                    در حال جستجو...
                  </div>
                ) : results.length > 0 ? (
                  <div className="relative">
                    <div className="grid auto-cols-[173px] grid-flow-col gap-3 overflow-x-auto">
                    {results.map((row) => {
                      const isSelected = selected?.id === row.id;
                      const name = row.nameFa || row.company;
                      return (
                        <Checkbox
                          key={row.id}
                          aria-label={name}
                          className={cn(
                            "group w-[173px] cursor-pointer rounded-[16px] border px-4 py-3 text-start transition-colors",
                            isSelected
                              ? "border-(--dash-action) bg-white"
                              : "border-transparent bg-(--field-muted) hover:bg-(--dash-track)",
                          )}
                          isSelected={isSelected}
                          slot={null}
                          onChange={() =>
                            setSelected(
                              isSelected
                                ? null
                                : { id: row.id, name, identityNumber: row.identityNumber },
                            )
                          }
                        >
                          <Checkbox.Content className="flex w-full min-w-0 flex-row items-center justify-between gap-3 overflow-hidden">
                            <Checkbox.Control className="size-5 shrink-0 rounded-[6px]">
                              <Checkbox.Indicator />
                            </Checkbox.Control>
                            <span className="flex min-w-0 flex-1 flex-col gap-1 overflow-hidden">
                              <span
                                className="w-full truncate text-xs font-medium text-foreground"
                                title={name}
                              >
                                {name}
                              </span>
                              <span
                                className="w-full truncate text-xs tabular-nums text-foreground"
                              >
                                {row.identityNumber === EMPTY_VALUE ? "" : row.identityNumber}
                              </span>
                            </span>
                          </Checkbox.Content>
                        </Checkbox>
                      );
                    })}
                    </div>
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 right-0 w-12"
                      style={{
                        background: "linear-gradient(270deg, rgba(255, 255, 255, 0) 0%, #FFFFFF 100%)",
                        transform: "rotate(-180deg)",
                      }}
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-0 w-12"
                      style={{
                        background: "linear-gradient(270deg, rgba(255, 255, 255, 0) 0%, #FFFFFF 100%)",
                      }}
                    />
                  </div>
                ) : searchKeyword.trim().length >= 3 && companySearch.isSuccess ? (
                  <p className="text-caption text-(--dash-muted)">{unitCreateLabels.emptySearch}</p>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <FormTextField
                  key="company-fa-name"
                  error={faNameError}
                  label={unitCreateLabels.companyName}
                  placeholder={unitCreateLabels.companyName}
                  value={form.faName}
                  onBlur={() => setTouched((prev) => ({ ...prev, faName: true }))}
                  onChange={(value) => setForm((prev) => ({ ...prev, faName: value }))}
                />

                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                  <RadioGroup
                    aria-label={unitCreateLabels.identityType}
                    className="flex h-10 flex-row items-center justify-center gap-6 sm:mt-7 [&_[data-slot=radio]]:mt-0!"
                    value={form.identity}
                    onChange={(value) =>
                      setForm((prev) => ({ ...prev, identity: value as IdentityKind }))
                    }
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
                    label={unitCreateLabels.identityNumber}
                    ltr
                    placeholder={unitCreateLabels.identityNumber}
                    value={form.identityNumber}
                    onBlur={() => setTouched((prev) => ({ ...prev, identityNumber: true }))}
                    onChange={(value) =>
                      setForm((prev) => ({ ...prev, identityNumber: value.replace(/\D/g, "") }))
                    }
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pt-3">
              <span className="flex items-center gap-2 text-sm font-medium text-(--dash-eyebrow)">
                <span className="size-2 rounded-full bg-(--dash-eyebrow)" />
                {unitCreateLabels.landSection}
              </span>
              <span className="h-0.5 flex-1 bg-(--dash-eyebrow)" />
            </div>

            <div className="flex flex-col gap-2">
              <SearchField
                className="mx-auto w-full max-w-[255px]"
                isCompactText
                isMuted
                placeholder="کد تفصیلی"
                value={form.landCode}
                onChange={handleCodeChange}
              />
              <p className="text-center text-caption text-(--dash-muted)">{unitCreateLabels.landHint}</p>
              {showErrors && formError && (
                <p className="text-center text-caption text-(--dash-danger)">{formError}</p>
              )}
            </div>

            {found && (
              <>
                <div className="grid grid-cols-1 gap-2 rounded-[16px] bg-(--dash-track) py-4 sm:grid-cols-2 sm:gap-0 sm:py-5">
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

                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3 sm:gap-4">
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
                  <FormTextField
                    error={employeesError}
                    inputMode="numeric"
                    label={unitEditLabels.employees}
                    value={form.employees}
                    onBlur={() => setTouched((prev) => ({ ...prev, employees: true }))}
                    onChange={(value) =>
                      setForm((prev) => ({ ...prev, employees: value.replace(/\D/g, "") }))
                    }
                  />
                </div>
              </>
            )}

            <Modal.Footer className="mt-3 justify-center gap-2">
              <Button
                className="px-5"
                isDisabled={!found || isBusy}
                type="button"
                onPress={submit}
              >
                {addUnit.isPending ? "در حال ثبت..." : unitCreateLabels.submit}
              </Button>
              <Button className="px-5" type="button" variant="secondary" onPress={close}>
                {unitCreateLabels.cancel}
              </Button>
            </Modal.Footer>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
