import checkIconUrl from "@/assets/images/icons/check-2.svg";
import { Button, Checkbox, Modal, ScrollShadow, Separator, Spinner } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { formatAmount } from "@/features/contracts/data";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/cn";
import { FormTextField } from "@/shared/components/FormTextField";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import type {
  TechnicalLandOption,
  TechnicalLandOptionBranch,
  TechnicalWaterBillRow,
} from "../api/technical-water-sewage.api";
import {
  useAddTechnicalWaterBill,
  useDeleteTechnicalWaterBill,
  useLandLastReadings,
  useTechnicalLandOptions,
  useUpdateTechnicalWaterBill,
  useUploadMeterImage,
} from "../hooks/useTechnicalWaterSewage";

const STEPS = [
  { id: 1, label: "جستجوی واحد صنعتی" },
  { id: 2, label: "انتخاب انشعاب آب" },
  { id: 3, label: "اطلاعات کنتور" },
] as const;

function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1 px-3 py-2.5">
      <span className="text-[11px] text-(--dash-muted)">{label}</span>
      <span className="text-sm font-medium text-(--dash-ink)">{value}</span>
    </div>
  );
}

function SelectMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={cn(
        "flex size-[26px] shrink-0 items-center justify-center rounded-[7px]",
        selected
          ? "bg-(--dash-action)"
          : "bg-(--dash-checkbox)",
      )}
    >
      {selected && <img alt="" aria-hidden className="size-3.5" src={checkIconUrl} />}
    </span>
  );
}

function MeterImageIcon() {
  return (
    <svg
      aria-hidden
      className="size-11 shrink-0 text-(--dash-ink)"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.25"
      viewBox="0 0 24 24"
    >
      <rect height="18" rx="5" width="18" x="3" y="3" />
      <circle cx="15.5" cy="8.5" r="1.5" />
      <path d="M21 15l-3.1-3.1a2 2 0 0 0-2.83 0L6 21" />
    </svg>
  );
}

function BranchCard({
  branch,
  lastReading,
  selected,
  onPress,
}: {
  branch: TechnicalLandOptionBranch;
  lastReading: number | undefined;
  selected: boolean;
  onPress?: () => void;
}) {
  const content = (
    <span className="grid min-w-0 flex-1 grid-cols-[1fr_1.25fr_1.1fr] text-start [&>*]:px-2 [&>*]:min-[640px]:px-5 [&>*+*]:border-s [&>*+*]:border-white">
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[11px] text-(--dash-muted)">سایز انشعاب</span>
        <span dir="ltr" className="self-start text-sm text-(--dash-ink)">
          {branch.size}
        </span>
      </span>
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[11px] text-(--dash-muted)">حداکثر مصرف مجاز</span>
        <span className="text-sm text-(--dash-ink)">
          {typeof branch.permittedWaterUsage === "number"
            ? `${formatAmount(branch.permittedWaterUsage)} متر مکعب`
            : "——"}
        </span>
      </span>
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[11px] text-(--dash-muted)">آخرین قرائت</span>
        <span className="text-sm text-(--dash-ink)">
          {lastReading !== undefined ? formatAmount(lastReading) : "ثبت نشده"}
        </span>
      </span>
    </span>
  );

  if (!onPress) {
    return (
      <div className="flex w-full items-center justify-start gap-3 rounded-[14px] bg-(--dash-track) py-4 ps-2 pe-4 text-start min-[640px]:pe-6 min-[640px]:ps-2">
        {content}
        <SelectMark selected={selected} />
      </div>
    );
  }

  return (
    <Button
      className="flex h-auto w-full items-center justify-start gap-3 rounded-[14px] bg-(--dash-track) py-4 ps-2 pe-4 text-start min-[640px]:pe-6 min-[640px]:ps-2 font-normal transition-colors hover:bg-(--dash-track)"
      variant="ghost"
      onPress={onPress}
    >
      {content}
      <SelectMark selected={selected} />
    </Button>
  );
}

function CheckboxRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Checkbox
      aria-label={label}
      className="group"
      isSelected={checked}
      onChange={onChange}
    >
      <Checkbox.Content className="flex items-start gap-3">
        <Checkbox.Control className="mt-0.5 size-4 rounded-[4px] bg-(--dash-checkbox-idle)">
          <Checkbox.Indicator />
        </Checkbox.Control>
        <span className="flex flex-col gap-1">
          <span className="text-sm text-(--dash-ink)">{label}</span>
          <span className="text-[11px] text-(--dash-muted)">{hint}</span>
        </span>
      </Checkbox.Content>
    </Checkbox>
  );
}

export function TechnicalWaterSewageFormDialog({
  isOpen,
  editing,
  onOpenChange,
}: {
  isOpen: boolean;
  editing: TechnicalWaterBillRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isEdit = editing !== null;
  const [step, setStep] = useState<1 | 2 | 3>(isEdit ? 3 : 1);
  const [search, setSearch] = useState("");
  const [selectedLand, setSelectedLand] = useState<TechnicalLandOption | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [meterNumber, setMeterNumber] = useState("");
  const [resetMeter, setResetMeter] = useState(false);
  const [brokenMeter, setBrokenMeter] = useState(false);
  const [manualUsage, setManualUsage] = useState("");
  const [imageId, setImageId] = useState("");
  const [fileName, setFileName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const trimmedSearch = search.trim();
  const delayedSearch = useDebouncedValue(trimmedSearch);
  const debouncedSearch = trimmedSearch === "" ? "" : delayedSearch;
  const landOptions = useTechnicalLandOptions(
    isEdit ? "" : debouncedSearch,
    isOpen && !isEdit,
  );
  const lastReadings = useLandLastReadings(isEdit ? null : (selectedLand?.id ?? null));
  const searchResults = trimmedSearch.length >= 3 ? (landOptions.data ?? []) : [];
  const uploadImage = useUploadMeterImage();
  const addBill = useAddTechnicalWaterBill();
  const updateBill = useUpdateTechnicalWaterBill();
  const deleteBill = useDeleteTechnicalWaterBill();

  useEffect(() => {
    if (!isOpen) return;
    setStep(isEdit ? 3 : 1);
    setSearch("");
    setSelectedLand(null);
    setSelectedBranchId(editing?.branchId ?? null);
    setMeterNumber(isEdit ? String(editing?.current ?? "") : "");
    setResetMeter(editing?.isReset ?? false);
    setBrokenMeter(editing?.isBroken ?? false);
    setManualUsage(isEdit && editing?.manualUsage ? String(editing.manualUsage) : "");
    setImageId(editing?.imageId ?? "");
    setFileName("");
    setConfirmDelete(false);
  }, [isOpen, isEdit, editing]);

  const selectedBranch = selectedLand?.branches.find((branch) => branch.id === selectedBranchId) ?? null;
  const needsManual = resetMeter || brokenMeter;
  const isPending = addBill.isPending || updateBill.isPending || deleteBill.isPending;
  const canSubmit =
    selectedBranchId !== null &&
    selectedBranchId !== "" &&
    meterNumber.trim() !== "" &&
    (!needsManual || manualUsage.trim() !== "") &&
    imageId !== "" &&
    !isPending &&
    !uploadImage.isPending;

  const close = () => {
    onOpenChange(false);
  };

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      const uploaded = await uploadImage.mutateAsync(file);
      if (uploaded) {
        setImageId(uploaded);
        setFileName(file.name);
      }
    } catch {
      setImageId("");
      setFileName("");
    }
  };

  const submit = () => {
    if (!canSubmit) return;
    const payload = {
      landId: isEdit ? editing?.landId : selectedLand?.id,
      branchId: selectedBranchId as string,
      meterNumber: Number(meterNumber),
      meterIsBroken: brokenMeter,
      manualUsage: needsManual ? Number(manualUsage) : 0,
      resetMeter,
      meterImage: imageId,
    };
    if (isEdit && editing) {
      updateBill.mutate(
        { itemId: editing.id, payload },
        {
          onSuccess: close,
        },
      );
      return;
    }
    addBill.mutate(payload, {
      onSuccess: close,
    });
  };

  const remove = () => {
    if (!editing) return;
    deleteBill.mutate(editing.id, { onSuccess: close });
  };

  const editBranchSize = editing?.branchDisplaySize ?? "——";

  const meterFields = (
    <div className="flex flex-col gap-4">
      <FormTextField
        hideLabel
        inputMode="numeric"
        label="عدد فعلی کنتور را وارد کنید"
        ltr
        name="meterNumber"
        pattern="[0-9]*"
        placeholder="عدد فعلی کنتور را وارد کنید"
        value={meterNumber}
        onChange={(value) => setMeterNumber(value.replace(/[^0-9]/g, ""))}
      />

      <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2">
        <CheckboxRow
          checked={resetMeter}
          hint="شمارنده از صفر شروع شده"
          label="ریست کنتور"
          onChange={setResetMeter}
        />
        <CheckboxRow
          checked={brokenMeter}
          hint="شمارنده خراب یا غیرقابل قرائت"
          label="کنتور خراب"
          onChange={setBrokenMeter}
        />
      </div>

      {needsManual && (
        <FormTextField
          inputMode="numeric"
          label="مصرف علی‌الحساب را وارد کنید"
          ltr
          name="manualUsage"
          pattern="[0-9]*"
          placeholder="مصرف علی‌الحساب را وارد کنید"
          value={manualUsage}
          onChange={(value) => setManualUsage(value.replace(/[^0-9]/g, ""))}
        />
      )}

      <div className="flex flex-col gap-2">
        <Button
          className="flex h-auto min-h-[76px] w-full items-center justify-center gap-5 rounded-[16px] bg-(--dash-track) px-4 py-4 hover:bg-(--dash-track)"
          isDisabled={uploadImage.isPending}
          variant="ghost"
          onPress={() => fileInputRef.current?.click()}
        >
          {uploadImage.isPending ? (
            <span className="flex items-center gap-2 text-sm text-(--dash-muted)">
              <Spinner size="sm" />
              در حال بارگذاری عکس...
            </span>
          ) : (
            <>
              <MeterImageIcon />
              <span className="flex flex-col items-center gap-1">
                <span className="text-sm text-(--dash-ink)">
                  {imageId ? "عکس کنتور بارگذاری شد." : "برای بارگذاری عکس کنتور کلیک کنید."}
                </span>
                <span className="text-xs text-(--dash-danger)">
                  {imageId ? fileName || "برای تغییر عکس دوباره کلیک کنید." : "ضروری است."}
                </span>
              </span>
            </>
          )}
        </Button>
        <input
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          type="file"
          onChange={(event) => {
            void pickImage(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
    </div>
  );

  const unitSummary = (
    <div className="grid grid-cols-3 overflow-hidden rounded-[14px] bg-(--dash-track) [&>*+*]:border-s [&>*+*]:border-white">
      <SummaryField
        label="نام واحد صنعتی"
        value={isEdit ? (editing?.company ?? "——") : (selectedLand?.owner ?? "——")}
      />
      <SummaryField
        label="کد تفصیلی"
        value={isEdit ? (editing?.code ?? "——") : (selectedLand?.code ?? "——")}
      />
      <SummaryField
        label={isEdit ? "سایز انشعاب" : "متراژ زمین"}
        value={isEdit ? editBranchSize : (selectedLand?.meterage ?? "——")}
      />
    </div>
  );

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
          aria-label={isEdit ? "ویرایش کنتور" : "قرائت کنتور جدید"}
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[600px] overflow-y-auto rounded-[24px] bg-white p-5 min-[640px]:min-h-[431px] min-[640px]:w-[calc(100vw-2rem)] min-[640px]:rounded-[28px] min-[640px]:p-7"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-5 top-5" />
          <Modal.Header>
            <Modal.Heading className="text-lg font-bold text-(--dash-ink)">
              {isEdit ? "ویرایش کنتور" : "قرائت کنتور جدید"}
            </Modal.Heading>
          </Modal.Header>

          <Modal.Body className="mt-4 flex flex-col gap-6 p-0 lg:min-h-[220px]">
            {confirmDelete ? (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-(--dash-ink)">
                  آیا از حذف این کنتورخوانی مطمئن هستید؟
                </p>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    className="rounded-full px-6"
                    variant="secondary"
                    onPress={() => setConfirmDelete(false)}
                  >
                    انصراف
                  </Button>
                  <Button
                    className="rounded-full bg-(--dash-danger) px-6 text-white"
                    isDisabled={deleteBill.isPending}
                    onPress={remove}
                  >
                    {deleteBill.isPending ? "در حال حذف..." : "حذف"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {isEdit ? (
                  <>
                    {unitSummary}
                    {meterFields}
                  </>
                ) : (
                  STEPS.map((item) => {
                    const active = item.id === step;
                    const done = item.id < step;
                    return (
                      // Each title sits above its own content, so neither can cover the other.
                      <section key={item.id} className="relative flex flex-col gap-3">
                        {item.id < STEPS.length && (
                          <Separator
                            className="absolute top-[19px] -bottom-[21px] start-[8px] w-0.5 bg-(--dash-step-idle)"
                            orientation="vertical"
                          />
                        )}
                        <Button
                          className={cn(
                            "h-auto w-fit min-w-0 justify-start gap-2 rounded-none bg-transparent px-0 py-0 text-start text-sm font-normal hover:bg-transparent",
                            active ? "font-medium text-(--dash-ink)" : "text-(--dash-muted)",
                            done ? "cursor-pointer" : "cursor-default",
                          )}
                          variant="ghost"
                          onPress={() => {
                            if (done) setStep(item.id as 1 | 2);
                          }}
                        >
                          <span
                            className={cn(
                              "relative z-10 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-sm font-medium leading-[18px] tabular-nums",
                              active && "bg-(--dash-action) text-white",
                              done && "bg-(--dash-step-done) text-white",
                              !active && !done && "bg-(--dash-step-idle) text-white",
                            )}
                          >
                            {item.id}
                          </span>
                          <span className="whitespace-nowrap">{item.label}</span>
                        {done && (
                          <svg
                            aria-hidden
                            className="size-4 shrink-0 text-(--dash-ink)"
                            fill="currentColor"
                            fillRule="evenodd"
                            viewBox="0 0 20 20"
                          >
                            <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm3.7 6.3l-4.4 4.4-2-2a.75.75 0 10-1.06 1.06l2.5 2.5a.75.75 0 001.06 0l4.9-4.9a.75.75 0 10-1.06-1.06z" />
                          </svg>
                        )}
                        </Button>

                        {item.id === 1 && (
                          <div className="min-w-0 ps-7 min-[640px]:ps-10">
                            {step === 1 ? (
                    <div className="flex flex-col gap-5">
                      <FormTextField
                        key="search-query"
                        autoFocus
                        autoComplete="off"
                        className="h-9! rounded-[10px]! text-right [direction:rtl] [unicode-bidi:isolate] focus:bg-(--field-muted)!"
                        hideLabel
                        label="جستجوی واحد صنعتی"
                        placeholder="جستجوی واحد صنعتی"
                        value={search}
                        onChange={(value) => {
                          setSearch(value);
                          setSelectedLand(null);
                          setSelectedBranchId(null);
                        }}
                      />

                      {trimmedSearch.length > 0 && trimmedSearch.length < 3 ? (
                        <p className="text-caption text-(--dash-muted)">
                          حداقل ۳ حرف از نام واحد صنعتی را وارد کنید
                        </p>
                      ) : trimmedSearch.length >= 3 && landOptions.isFetching ? (
                        <div className="flex items-center justify-center gap-2 py-2 text-caption text-(--dash-muted)">
                          <Spinner size="sm" />
                          در حال جستجو...
                        </div>
                      ) : searchResults.length > 0 ? (
                        <ScrollShadow orientation="horizontal" className="w-full" size={40}>
                          <div className="flex w-max flex-nowrap items-stretch gap-3">
                            {searchResults.map((land) => {
                              const isSelected = selectedLand?.id === land.id;
                              return (
                                <Checkbox
                                  key={land.id}
                                  aria-label={land.owner}
                                  className={cn(
                                    "group w-[173px] shrink-0 cursor-pointer rounded-[16px] border px-3 pt-2.5 pb-1.5 text-start transition-colors",
                                    isSelected
                                      ? "border-(--dash-action) bg-(--field-muted)"
                                      : "border-transparent bg-(--field-muted) hover:bg-(--dash-track)",
                                  )}
                                  isSelected={isSelected}
                                  slot={null}
                                  onChange={() => {
                                    if (isSelected) {
                                      setSelectedLand(null);
                                      setSelectedBranchId(null);
                                    } else {
                                      setSelectedLand(land);
                                      setSelectedBranchId(land.branches[0]?.id ?? null);
                                    }
                                  }}
                                >
                                  <Checkbox.Content className="flex w-full min-w-0 flex-row items-center justify-between gap-4 overflow-hidden">
                                    <Checkbox.Control className="size-6 shrink-0 rounded-[7px]">
                                      <Checkbox.Indicator />
                                    </Checkbox.Control>
                                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
                                      <span
                                        className="w-full truncate text-start text-[11px] font-medium text-foreground"
                                        title={land.owner}
                                      >
                                        {land.owner}
                                      </span>
                                      <span
                                        className="w-full truncate text-right text-[11px] tabular-nums text-foreground"
                                        dir="ltr"
                                      >
                                        {land.code}
                                      </span>
                                    </span>
                                  </Checkbox.Content>
                                </Checkbox>
                              );
                            })}
                          </div>
                        </ScrollShadow>
                      ) : landOptions.isError ? (
                        <p className="text-caption text-(--dash-danger)">
                          {getErrorMessage(landOptions.error, "دریافت واحدهای صنعتی انجام نشد")}
                        </p>
                      ) : trimmedSearch.length >= 3 && landOptions.isSuccess ? (
                        <p className="text-caption text-(--dash-muted)">واحدی با این نام پیدا نشد</p>
                      ) : null}
                    </div>
                            ) : (
                              unitSummary
                            )}
                          </div>
                        )}

                        {item.id === 2 && step === 2 && selectedLand && (
                          <div className="min-w-0 ps-7 min-[640px]:ps-10">
                            {selectedLand.branches.length === 0 ? (
                              <p className="rounded-2xl bg-(--dash-track) px-4 py-5 text-center text-xs text-(--dash-muted)">
                                برای این واحد انشعاب آب ثبت نشده است.
                              </p>
                            ) : (
                              <div className="flex flex-col gap-4">
                                {selectedLand.branches.map((branch) => (
                                  <BranchCard
                                    key={branch.id}
                                    branch={branch}
                                    lastReading={lastReadings.data?.[branch.id]}
                                    selected={selectedBranchId === branch.id}
                                    onPress={() => setSelectedBranchId(branch.id)}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {item.id === 2 && step === 3 && selectedBranch && (
                          <div className="min-w-0 ps-7 min-[640px]:ps-10">
                            <BranchCard
                              branch={selectedBranch}
                              lastReading={lastReadings.data?.[selectedBranch.id]}
                              selected
                            />
                          </div>
                        )}

                        {item.id === 3 && step === 3 && (
                          <div className="min-w-0 ps-7 min-[640px]:ps-10">{meterFields}</div>
                        )}
                      </section>
                    );
                  })
                )}
              </div>
            )}
          </Modal.Body>

          {!confirmDelete && (
            <Modal.Footer className={cn("mt-6 flex items-center gap-3", isEdit ? "justify-between" : "justify-start")}>
              {isEdit ? (
                <Button
                  className="rounded-full bg-(--dash-danger) px-5 text-white"
                  isDisabled={isPending}
                  type="button"
                  onPress={() => setConfirmDelete(true)}
                >
                  حذف
                </Button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                {!isEdit && step < 3 ? (
                  <Button
                    className="px-6"
                    isDisabled={
                      step === 1 ? selectedLand === null : selectedBranchId === null
                    }
                    type="button"
                    onPress={() => setStep((prev) => (prev === 1 ? 2 : 3))}
                  >
                    تایید
                  </Button>
                ) : (
                  <Button
                    className="px-6"
                    isDisabled={!canSubmit}
                    type="button"
                    onPress={submit}
                  >
                    {isPending ? "در حال ثبت..." : "تایید"}
                  </Button>
                )}
                <Button className="px-6" type="button" variant="secondary" onPress={close}>
                  {isEdit ? "انصراف" : "لغو"}
                </Button>
              </div>
            </Modal.Footer>
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}