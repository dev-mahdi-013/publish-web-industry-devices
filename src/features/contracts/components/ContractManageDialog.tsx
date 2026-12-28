import { Button, Modal, toast } from "@heroui/react";
import { getLocalTimeZone, parseDate, today } from "@internationalized/date";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { FormTextField } from "@/shared/components/FormTextField";
import { PersianDateField } from "@/shared/components/PersianDateField";
import { SelectField } from "@/shared/components/SelectField";
import { formatNumberInput, sanitizeNumberInput } from "@/shared/hooks/useNumberField";
import {
  addLandLimitedAccess,
  addLandWaterBranch,
  removeLandLimitedAccess,
  removeLandWaterBranch,
  updateLandSubCode,
  type ApiLand,
} from "../api/contracts.api";
import type { Contract } from "../data";

const branchSizeOptions = ["1/2", "3/4", "1", "1 1/4", "1 1/2", "2", "3", "4"];

function isoFromTimestamp(ms?: number) {
  if (!ms || ms < 0) return "";
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return "";
  const pad2 = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function Section({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-4", className)}>
      <h3 className="flex items-center gap-3 text-start text-sm font-bold text-(--dash-ink)">
        {title}
        <span className="h-px flex-1 bg-[#E6E8E6]" />
      </h3>
      {children}
    </section>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 16 16">
      <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg aria-hidden className="size-3" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 16 16">
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" strokeLinecap="round" />
    </svg>
  );
}

/** «مدیریت»: accounting code, water branches and access limit of one land. */
export function ContractManageDialog({
  isOpen,
  land,
  contract,
  onOpenChange,
}: {
  isOpen: boolean;
  land: ApiLand | null;
  contract: Contract;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [subCode, setSubCode] = useState("");
  const [branchSize, setBranchSize] = useState("1 1/2");
  const [waterVolume, setWaterVolume] = useState("");
  const [endDate, setEndDate] = useState("");
  const [limitDescription, setLimitDescription] = useState("");
  const [limitTouched, setLimitTouched] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<
    { type: "branch"; id: string } | { type: "limit" } | null
  >(null);

  const landId = land?._id ?? "";

  useEffect(() => {
    if (!isOpen) return;
    setSubCode(land?.financialData?.subCodeId ?? "");
    setWaterVolume("");
    setEndDate(isoFromTimestamp(land?.limitedAccess?.endDate) || today(getLocalTimeZone()).toString());
    setLimitDescription(land?.limitedAccess?.description ?? "");
    setLimitTouched(false);
  }, [isOpen, land]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["industry", "land", contract.code] });
    queryClient.invalidateQueries({ queryKey: ["industry", "lands"] });
  };

  const subCodeMutation = useMutation({
    mutationFn: () => updateLandSubCode(landId, subCode.trim()),
    onSuccess: () => {
      toast.success("کد حسابداری ذخیره شد");
      refresh();
      onOpenChange(false);
    },
  });

  const addBranchMutation = useMutation({
    mutationFn: () =>
      addLandWaterBranch(landId, {
        branchSize,
        maxPermittedWater: Number(sanitizeNumberInput(waterVolume)),
      }),
    onSuccess: () => {
      toast.success("انشعاب آب اضافه شد");
      setWaterVolume("");
      refresh();
    },
  });

  const removeBranchMutation = useMutation({
    mutationFn: (branchId: string) => removeLandWaterBranch(landId, branchId),
    onSuccess: () => {
      toast.success("انشعاب آب حذف شد");
      refresh();
    },
  });

  const addLimitMutation = useMutation({
    mutationFn: () =>
      addLandLimitedAccess(landId, {
        endDate: new Date(`${endDate}T23:59:59`).getTime(),
        description: limitDescription.trim(),
      }),
    onSuccess: () => {
      toast.success("محدودیت دسترسی اعمال شد");
      refresh();
      onOpenChange(false);
    },
  });

  const removeLimitMutation = useMutation({
    mutationFn: () => removeLandLimitedAccess(landId),
    onSuccess: () => {
      toast.success("محدودیت دسترسی حذف شد");
      refresh();
      onOpenChange(false);
    },
  });

  const minEndDate = today(getLocalTimeZone());
  const isEndDateValid = endDate !== "" && parseDate(endDate).compare(minEndDate) >= 0;
  const limitDescriptionError =
    limitTouched &&
    (limitDescription.trim().length < 1 || limitDescription.trim().length > 300)
      ? "توضیحات باید بین ۱ تا ۳۰۰ کاراکتر باشد"
      : null;

  const submitLimit = () => {
    if (!isEndDateValid || limitDescription.trim().length < 1 || limitDescription.trim().length > 300) {
      setLimitTouched(true);
      return;
    }
    addLimitMutation.mutate();
  };

  const branches = land?.financialData?.waterBranches ?? [];
  const hasLimit = Boolean(land?.limitedAccess);
  const busy =
    subCodeMutation.isPending ||
    addBranchMutation.isPending ||
    removeBranchMutation.isPending ||
    addLimitMutation.isPending ||
    removeLimitMutation.isPending;

  const confirmRemove = () => {
    if (!pendingRemove) return;
    if (pendingRemove.type === "branch") {
      removeBranchMutation.mutate(pendingRemove.id, {
        onSettled: () => setPendingRemove(null),
      });
    } else {
      removeLimitMutation.mutate(undefined, { onSettled: () => setPendingRemove(null) });
    }
  };

  return (
    <>
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => {
        if (!open) onOpenChange(false);
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="مدیریت اطلاعات شرکت"
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[1180px] overflow-y-auto rounded-[24px] bg-white p-5 min-[640px]:w-[calc(100vw-2rem)] min-[640px]:p-7"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-5 top-6" />
          <Modal.Body className="flex flex-col gap-6 p-0 pt-1">
            <span className="text-start text-[20px] font-bold text-(--dash-ink)">
              مدیریت اطلاعات شرکت
            </span>

            <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr_1fr] lg:gap-0">
              <Section className="lg:pe-7" title="حسابداری">
                <div className="mt-2 mr-[2px]">
                  <FormTextField
                    inputMode="numeric"
                    className="!h-9"
                    label="کد حسابداری"
                    ltr
                    name="subCode"
                    value={subCode}
                    onChange={(value) => setSubCode(sanitizeNumberInput(value))}
                  />
                </div>
                <p className="mt-2 text-start text-xs leading-6 text-(--dash-muted)">
                  کد اشتراک، کدی است که در سیستم مالی آب و فاضلاب، زباله و نخاله و فاکتورها ثبت
                  می‌شود. در صورت وارد نکردن این کد، کد تفصیلی ثبت خواهد شد.
                </p>
                <Button
                  className=" w-fit rounded-full bg-(--dash-action) px-5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                  isDisabled={busy || subCode.trim() === ""}
                  type="button"
                  onPress={() => subCodeMutation.mutate()}
                >
                  ثبت کد حسابداری
                </Button>
              </Section>

              <Section className="lg:px-7" title="آبرسانی">
                <div className="flex items-center gap-2">
                  <Button
                    aria-label="افزودن انشعاب"
                    className="flex size-7 min-w-0 shrink-0 items-center justify-center rounded-full bg-(--dash-action) p-0 text-white disabled:cursor-not-allowed disabled:opacity-50"
                    isDisabled={busy || waterVolume === ""}
                    type="button"
                    onPress={() => addBranchMutation.mutate()}
                  >
                    <PlusIcon />
                  </Button>
                  <SelectField
                    className="h-9! min-w-0 flex-1 rounded-full px-4 text-xs text-(--dash-ink)"
                    label="سایز انشعاب"
                    options={branchSizeOptions.map((size) => ({ value: size, label: size }))}
                    value={branchSize}
                    onChange={setBranchSize}
                  />
                  <div className="min-w-0 flex-1">
                    <FormTextField
                      className="h-9! min-h-0 rounded-full px-4 text-xs"
                      hideLabel
                      inputMode="numeric"
                      label="حداکثر مصرف"
                      placeholder="حداکثر مصرف"
                      value={formatNumberInput(waterVolume)}
                      onChange={(value) => setWaterVolume(sanitizeNumberInput(value))}
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <div className="flex items-center gap-3 rounded-full bg-(--field-muted) px-4 py-2 text-xs text-(--dash-muted)">
                    <span className="w-6" />
                    <span className="flex-1 text-center">سایز</span>
                    <span className="flex-1 text-center">حداکثر مصرف</span>
                  </div>
                  {branches.length === 0 ? (
                    <span className="py-3 text-center text-xs text-(--dash-muted)">
                      انشعابی ثبت نشده است.
                    </span>
                  ) : (
                    branches.map((branch, index) => (
                      <div
                        key={branch._id ?? index}
                        className="flex items-center gap-3 border-b border-(--dash-border) px-4 py-3 text-sm text-(--dash-ink)"
                      >
                        {branch._id ? (
                          <Button
                            aria-label="حذف انشعاب"
                            className="flex size-6  items-center justify-center rounded-full bg-(--dash-danger) p-0 text-white disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-3.5"
                            isDisabled={busy}
                            type="button"
                            onPress={() => setPendingRemove({ type: "branch", id: branch._id as string })}
                          >
                            <CrossIcon />
                          </Button>
                        ) : (
                          <span className="w-6" />
                        )}
                        <span className="flex-1 text-center" dir="ltr">
                          {branch.displaySize ?? "——"}
                        </span>
                        <span className="flex-1 text-center" dir="ltr">
                          {formatNumberInput(String(branch.permittedWaterUsage ?? 0))}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </Section>

              <Section className="lg:ps-7" title="محدودیت دسترسی">
                <PersianDateField
                  minValue={minEndDate}
                  label="تاریخ محدودیت"
                  value={endDate}
                  onChange={setEndDate}
                />
                <div className="mt-2">
                  <FormTextField
                    className="ml-[2px] !h-9"
                    error={limitDescriptionError}
                    label="توضیحات"
                    maxLength={300}
                    name="limitDescription"
                    placeholder="بیان علت محدودیت"
                    value={limitDescription}
                    onBlur={() => setLimitTouched(true)}
                    onChange={setLimitDescription}
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    className=" rounded-full bg-(--dash-danger) px-4 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                    isDisabled={busy || !hasLimit}
                    type="button"
                    onPress={() => setPendingRemove({ type: "limit" })}
                  >
                    حذف محدودیت
                  </Button>
                  <Button
                    className="rounded-full bg-(--dash-action) px-4 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                    isDisabled={busy || !isEndDateValid}
                    type="button"
                    onPress={submitLimit}
                  >
                    ثبت محدودیت
                  </Button>
                </div>
              </Section>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
    {pendingRemove !== null && (
      <Modal.Backdrop
        isOpen
        variant="blur"
        onOpenChange={(open) => {
          if (!open && !removeBranchMutation.isPending && !removeLimitMutation.isPending) {
            setPendingRemove(null);
          }
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="تایید حذف"
            className="max-w-[420px] rounded-[24px] bg-white p-5"
            dir="rtl"
          >
            <Modal.Body className="flex flex-col gap-4 p-0">
              <p className="text-base font-medium text-(--dash-ink)">
                {pendingRemove.type === "limit"
                  ? "آیا از حذف محدودیت دسترسی مطمئن هستید؟"
                  : "آیا از حذف این انشعاب آب مطمئن هستید؟"}
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  className="rounded-full px-6"
                  isDisabled={removeBranchMutation.isPending || removeLimitMutation.isPending}
                  variant="secondary"
                  onPress={() => setPendingRemove(null)}
                >
                  لغو
                </Button>
                <Button
                  className="rounded-full bg-(--dash-action) px-6 text-white"
                  isDisabled={removeBranchMutation.isPending || removeLimitMutation.isPending}
                  onPress={confirmRemove}
                >
                  تایید
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    )}
    </>
  );
}
