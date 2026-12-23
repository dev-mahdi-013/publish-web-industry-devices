import { RestartIcon } from "@solar-icons/react/linear/restart";
import { Button, Checkbox, Modal, ScrollShadow, Separator, Spinner, toast } from "@heroui/react";
import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/cn";
import { FormTextField } from "@/shared/components/FormTextField";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import type { TechnicalLandOption } from "../api/technical-water-sewage.api";
import {
  useAddTechnicalWaterBill,
  useLandLastReadings,
  useMeterImageUrl,
  useTechnicalLandOptions,
  useUploadMeterImage,
} from "../hooks/useTechnicalWaterSewage";
import {
  BranchCard,
  MeterFields,
  SummaryField,
} from "./TechnicalWaterSewageDialogParts";
import {
  SHOW_WATER_SEWAGE_COST_PREVIEW,
  WaterSewageCostPreview,
} from "./WaterSewageCostPreview";

const STEPS = [
  { id: 1, label: "جستجوی واحد صنعتی" },
  { id: 2, label: "انتخاب انشعاب آب" },
  { id: 3, label: "اطلاعات کنتور" },
] as const;

export function TechnicalWaterSewageAddDialog({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [search, setSearch] = useState("");
  const [selectedLand, setSelectedLand] = useState<TechnicalLandOption | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [meterNumber, setMeterNumber] = useState("");
  const [resetMeter, setResetMeter] = useState(false);
  const [brokenMeter, setBrokenMeter] = useState(false);
  const [manualUsage, setManualUsage] = useState("");
  const [imageId, setImageId] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDownloadingImage, setDownloadingImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  const trimmedSearch = search.trim();
  const delayedSearch = useDebouncedValue(trimmedSearch);
  const debouncedSearch = trimmedSearch === "" ? "" : delayedSearch;
  const landOptions = useTechnicalLandOptions(debouncedSearch, isOpen);
  const lastReadings = useLandLastReadings(selectedLand?.id ?? null);
  const meterImageUrl = useMeterImageUrl(imageId);
  const searchResults = trimmedSearch.length >= 3 ? (landOptions.data ?? []) : [];
  const uploadImage = useUploadMeterImage();
  const addBill = useAddTechnicalWaterBill();

  useEffect(() => {
    if (uploadedFile) {
      const url = URL.createObjectURL(uploadedFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(meterImageUrl.data ?? "");
    return undefined;
  }, [uploadedFile, meterImageUrl.data]);

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setSearch("");
    setSelectedLand(null);
    setSelectedBranchId(null);
    setMeterNumber("");
    setResetMeter(false);
    setBrokenMeter(false);
    setManualUsage("");
    setImageId("");
    setUploadedFile(null);
    setDownloadingImage(false);
  }, [isOpen]);

  const selectedBranch =
    selectedLand?.branches.find((branch) => branch.id === selectedBranchId) ?? null;
  const needsManual = resetMeter || brokenMeter;
  const previousReading = selectedBranchId ? (lastReadings.data?.[selectedBranchId] ?? 0) : 0;
  const waterUsage = needsManual
    ? Number(manualUsage || 0)
    : Math.max(0, Number(meterNumber || 0) - previousReading);
  const isPending = addBill.isPending;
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
        setUploadedFile(file);
      }
    } catch {
      return;
    }
  };

  const downloadImage = async () => {
    if (!imageId) return;
    const openInNewTab = (href: string) => {
      const link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    };
    if (uploadedFile) {
      const objectUrl = URL.createObjectURL(uploadedFile);
      openInNewTab(objectUrl);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      return;
    }
    setDownloadingImage(true);
    try {
      const url = meterImageUrl.data ?? (await meterImageUrl.refetch()).data;
      if (!url) {
        toast.danger("دریافت تصویر کنتور با خطا مواجه شد");
        return;
      }
      openInNewTab(url);
    } catch {
      toast.danger("دریافت تصویر کنتور با خطا مواجه شد");
    } finally {
      setDownloadingImage(false);
    }
  };

  const submit = () => {
    if (!canSubmit) return;
    addBill.mutate(
      {
        landId: selectedLand?.id,
        branchId: selectedBranchId as string,
        meterNumber: Number(meterNumber),
        meterIsBroken: brokenMeter,
        manualUsage: needsManual ? Number(manualUsage) : 0,
        resetMeter,
        meterImage: imageId,
      },
      { onSuccess: close },
    );
  };

  const meterFields = (
    <MeterFields
      brokenMeter={brokenMeter}
      imageId={imageId}
      imageUrl={previewUrl}
      isDownloadingImage={isDownloadingImage}
      isUploadingImage={uploadImage.isPending}
      manualUsage={manualUsage}
      meterNumber={meterNumber}
      resetMeter={resetMeter}
      onBrokenMeterChange={setBrokenMeter}
      onDownloadImage={() => void downloadImage()}
      onManualUsageChange={setManualUsage}
      onMeterNumberChange={setMeterNumber}
      onPickImage={(file) => void pickImage(file)}
      onResetMeterChange={setResetMeter}
    />
  );

  const unitSummary = (
    <div className="grid grid-cols-3 overflow-hidden rounded-[14px] bg-(--dash-track) [&>*]:relative [&>*+*]:before:absolute [&>*+*]:before:start-0 [&>*+*]:before:top-1/2 [&>*+*]:before:h-1/2 [&>*+*]:before:w-px [&>*+*]:before:-translate-y-1/2 [&>*+*]:before:bg-white">
      <SummaryField label="نام واحد صنعتی" value={selectedLand?.owner ?? "——"} />
      <SummaryField label="کد تفصیلی" value={selectedLand?.code ?? "——"} />
      <SummaryField label="متراژ زمین" value={selectedLand?.meterage ?? "——"} />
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
          aria-label="قرائت کنتور جدید"
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[600px] overflow-hidden rounded-[24px] bg-white p-4 min-[640px]:min-h-[431px] min-[640px]:w-[calc(100vw-2rem)] min-[640px]:rounded-[28px] min-[640px]:p-7"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-5 top-5" />
          <Modal.Header>
            <Modal.Heading className="text-[20px] font-bold text-(--dash-ink)">
              قرائت کنتور جدید
            </Modal.Heading>
          </Modal.Header>

          <Modal.Body className="mt-7 flex flex-col gap-6 p-0 lg:min-h-[220px]">
            <div className="flex flex-col gap-5">
              {STEPS.map((item) => {
                const active = item.id === step;
                const done = item.id < step;
                return (
                  // Each title sits above its own content, so neither can cover the other.
                  <section key={item.id} className="relative flex flex-col gap-1.5">
                    {item.id < STEPS.length && (
                      <Separator
                        className="absolute top-[19px] -bottom-[21px] start-[8px] w-0.5 bg-(--dash-step-idle)"
                        orientation="vertical"
                      />
                    )}
                    <Button
                      className={cn(
                        "h-auto w-fit min-w-0 justify-start gap-2 rounded-none bg-transparent px-0 py-0 text-start text-sm font-normal hover:bg-transparent",
                        active || done
                          ? "font-medium text-(--dash-ink-strong)"
                          : "text-(--dash-muted)",
                        done ? "cursor-pointer" : "cursor-default",
                      )}
                      variant="ghost"
                      onPress={() => {
                        if (done) setStep(item.id as 1 | 2);
                      }}
                    >
                      <span
                        className={cn(
                          "relative z-10 flex h-[18px] w-[18px] items-center justify-center rounded-full pt-[3px] text-sm font-medium leading-[18px] tabular-nums",
                          item.id === 1 && "ps-[2px]",
                          active && "bg-(--dash-action) text-white",
                          done && "bg-(--dash-step-done) text-white",
                          !active && !done && "bg-(--dash-step-idle) text-white",
                        )}
                      >
                        {item.id}
                      </span>
                      <span className="whitespace-nowrap">{item.label}</span>
                      {done && (
                        <span className="flex size-4 items-center justify-center rounded-full bg-(--dash-ink-strong)">
                          <RestartIcon aria-hidden className="size-3 text-white" />
                        </span>
                      )}
                    </Button>

                    {item.id === 1 && (
                      <div className="min-w-0 ps-[22px] pe-[2px] min-[640px]:ps-[42px]">
                        {step === 1 ? (
                          <div className="flex flex-col gap-5">
                            <FormTextField
                              key="search-query"
                              autoFocus
                              autoComplete="off"
                              className="text-start [direction:auto] focus:bg-(--field-muted)!"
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
                      <div className="min-w-0 ps-[22px] pe-[2px] min-[640px]:ps-[42px]">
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
                      <div className="min-w-0 ps-[22px] pe-[2px] min-[640px]:ps-[42px]">
                        <BranchCard
                          branch={selectedBranch}
                          lastReading={lastReadings.data?.[selectedBranch.id]}
                          selected
                        />
                      </div>
                    )}

                    {item.id === 3 && step === 3 && (
                      <div className="flex min-w-0 flex-col gap-5 ps-[22px] pe-[2px] min-[640px]:ps-[42px]">
                        {SHOW_WATER_SEWAGE_COST_PREVIEW && (
                          <WaterSewageCostPreview
                            branchSize={selectedBranch?.sizeValue ?? 0}
                            enabled={step === 3}
                            landMeterage={selectedLand?.meterageValue ?? 0}
                            permittedWaterUsage={selectedBranch?.permittedWaterUsage ?? 0}
                            personsCount={selectedLand?.personCount ?? 0}
                            warnCount={0}
                            waterUsage={waterUsage}
                          />
                        )}
                        {meterFields}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </Modal.Body>

          <Modal.Footer className="mt-6 flex items-center justify-start gap-3">
            <div className="flex w-full items-center gap-2 min-[640px]:w-auto">
              {step < 3 ? (
                <Button
                  className="flex-1 px-6 min-[640px]:flex-none"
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
                  className="flex-1 px-6 min-[640px]:flex-none"
                  isDisabled={!canSubmit}
                  type="button"
                  onPress={submit}
                >
                  {isPending ? "در حال ثبت..." : "تایید"}
                </Button>
              )}
              <Button
                className="flex-1 px-6 min-[640px]:flex-none"
                type="button"
                variant="secondary"
                onPress={close}
              >
                لغو
              </Button>
            </div>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
