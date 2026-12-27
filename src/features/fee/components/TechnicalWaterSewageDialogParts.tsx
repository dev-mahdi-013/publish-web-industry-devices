import { CheckIcon } from "@solar-icons/react/linear/check";
import { Button, Checkbox, Modal, Spinner } from "@heroui/react";
import { useRef, useState } from "react";
import { formatAmount } from "@/features/contracts/data";
import { cn } from "@/lib/cn";
import { FormTextField } from "@/shared/components/FormTextField";
import { formatNumberInput, sanitizeNumberInput } from "@/shared/hooks/useNumberField";
import type { TechnicalLandOptionBranch } from "../api/technical-water-sewage.api";

export function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center px-1.5 py-2.5 min-[640px]:px-3 pt-3">
      <span className="text-center text-[10px] text-(--dash-muted) min-[640px]:text-[11px]">{label}</span>
      <span className="text-center text-[13px] font-medium break-words text-(--dash-ink) min-[640px]:text-sm">{value}</span>
    </div>
  );
}

export function SelectMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-[7px]",
        selected
          ? "bg-(--dash-action)"
          : "bg-(--dash-checkbox)",
      )}
    >
      {selected && <CheckIcon aria-hidden className="size-5 text-white" />}
    </span>
  );
}

function CameraIcon() {
  return (
    <svg
      aria-hidden
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      <path d="M4 8.5h2.6l1.5-2.3h7.8l1.5 2.3H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13.5" r="3.2" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg
      aria-hidden
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      <path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5" />
    </svg>
  );
}

function MeterImageIcon() {
  return (
    <svg
      aria-hidden
      className="size-11 shrink-0 text-(--dash-upload-icon)"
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

export function BranchCard({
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
    <span className="grid min-w-0 flex-1 grid-cols-[1fr_1.25fr_1.1fr] text-start [&>*]:px-1.5 [&>*]:min-[640px]:px-5 [&>*+*]:border-s [&>*+*]:border-white">
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[10px] text-(--dash-muted) min-[640px]:text-[11px]">سایز انشعاب</span>
        <span dir="ltr" className="self-start text-[12px] font-medium text-(--dash-ink) min-[640px]:text-sm">
          {branch.size}
        </span>
      </span>
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[10px] text-(--dash-muted) min-[640px]:text-[11px]">حداکثر مصرف مجاز</span>
        <span className="text-[12px] font-medium text-(--dash-ink) min-[640px]:text-sm">
          {typeof branch.permittedWaterUsage === "number"
            ? `${formatAmount(branch.permittedWaterUsage)} متر مکعب`
            : "——"}
        </span>
      </span>
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[10px] text-(--dash-muted) min-[640px]:text-[11px]">آخرین قرائت</span>
        <span className="text-[12px] font-medium text-(--dash-ink) min-[640px]:text-sm">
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
          <span className="text-[11px] text-(--dash-checkbox-hint)">{hint}</span>
        </span>
      </Checkbox.Content>
    </Checkbox>
  );
}

export function MeterFields({
  meterNumber,
  onMeterNumberChange,
  resetMeter,
  onResetMeterChange,
  brokenMeter,
  onBrokenMeterChange,
  manualUsage,
  onManualUsageChange,
  imageId,
  imageUrl,
  isUploadingImage,
  isDownloadingImage,
  onPickImage,
  onDownloadImage,
}: {
  meterNumber: string;
  onMeterNumberChange: (value: string) => void;
  resetMeter: boolean;
  onResetMeterChange: (checked: boolean) => void;
  brokenMeter: boolean;
  onBrokenMeterChange: (checked: boolean) => void;
  manualUsage: string;
  onManualUsageChange: (value: string) => void;
  imageId: string;
  imageUrl: string;
  isUploadingImage: boolean;
  isDownloadingImage: boolean;
  onPickImage: (file: File | undefined) => void;
  onDownloadImage: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [sourceDialogOpen, setSourceDialogOpen] = useState(false);
  const isMobile =
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 768px) and (pointer: coarse)").matches;
  const needsManual = resetMeter || brokenMeter;
  const openPicker = () => {
    if (isMobile) setSourceDialogOpen(true);
    else fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col gap-6">
      <FormTextField
        hideLabel
        inputMode="numeric"
        label="عدد فعلی کنتور را وارد کنید"
        ltr
        name="meterNumber"
        pattern="[0-9]*"
        placeholder="عدد فعلی کنتور را وارد کنید"
        value={formatNumberInput(meterNumber)}
        onChange={(value) => onMeterNumberChange(sanitizeNumberInput(value))}
      />

      <div className="grid grid-cols-2 gap-3 min-[640px]:gap-4 [&>*:nth-child(2)]:justify-self-end">
        <CheckboxRow
          checked={resetMeter}
          hint="شمارنده از صفر شروع شده"
          label="ریست کنتور"
          onChange={(checked) => {
            onResetMeterChange(checked);
            if (checked) onBrokenMeterChange(false);
          }}
        />
        <CheckboxRow
          checked={brokenMeter}
          hint="شمارنده خراب یا غیرقابل قرائت"
          label="کنتور خراب"
          onChange={(checked) => {
            onBrokenMeterChange(checked);
            if (checked) onResetMeterChange(false);
          }}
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
          value={formatNumberInput(manualUsage)}
          onChange={(value) => onManualUsageChange(sanitizeNumberInput(value))}
        />
      )}

      <div className="mb-2 flex flex-col gap-2 ms-[2px] me-[2px]">
        {imageUrl ? (
          <div className="relative w-full overflow-hidden rounded-[16px] border border-dashed border-(--dash-step-idle) bg-(--dash-track)">
            <img alt="عکس کنتور" className="h-[230px] w-full object-cover" src={imageUrl} />
            <Button
              isIconOnly
              aria-label="بزرگ‌نمایی عکس کنتور"
              className="absolute start-3 top-3 size-10 min-w-0 rounded-full bg-white p-0 text-(--dash-ink) shadow hover:bg-white"
              isDisabled={isDownloadingImage}
              onPress={onDownloadImage}
            >
              {isDownloadingImage ? <Spinner size="sm" /> : <ExpandIcon />}
            </Button>
            <Button
              className="absolute bottom-4 end-4 h-10 gap-2 rounded-full bg-white px-4 text-(--dash-ink) shadow hover:bg-white"
              isDisabled={isUploadingImage}
              onPress={openPicker}
            >
              {isUploadingImage ? <Spinner size="sm" /> : <CameraIcon />}
              تغییر تصویر کنتور
            </Button>
          </div>
        ) : (
          <Button
            className="flex h-auto min-h-[76px]"
            isDisabled={isUploadingImage}
            variant="ghost"
            onPress={openPicker}
          >
            {isUploadingImage ? (
              <span className="flex items-center gap-2 text-sm text-(--dash-muted)">
                <Spinner size="sm" />
                در حال بارگذاری عکس...
              </span>
            ) : (
              <>
                <MeterImageIcon />
                <span className="flex flex-col items-center gap-1">
                  <span className="text-[10px] text-(--dash-ink)">
                    {imageId ? "عکس کنتور بارگذاری شد." : "برای بارگذاری عکس کنتور کلیک کنید."}
                  </span>
                  <span className="text-[10px] text-(--dash-danger)">
                    {imageId ? "برای تغییر عکس دوباره کلیک کنید." : "ضروری است."}
                  </span>
                </span>
              </>
            )}
          </Button>
        )}
        <input
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          type="file"
          onChange={(event) => {
            onPickImage(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <input
          ref={cameraInputRef}
          accept="image/*"
          capture="environment"
          className="hidden"
          type="file"
          onChange={(event) => {
            onPickImage(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>

      <Modal.Backdrop
        isOpen={sourceDialogOpen}
        variant="blur"
        onOpenChange={(open) => {
          if (!open) setSourceDialogOpen(false);
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="انتخاب عکس کنتور"
            className="max-w-[360px] rounded-[24px] bg-white p-5"
            dir="rtl"
          >
            <Modal.CloseTrigger className="start-auto end-5 top-5" />
            <Modal.Body className="flex flex-col gap-3 p-0">
              <p className="mb-2 text-base font-medium text-(--dash-ink)">عکس کنتور</p>
              <Button
                className="w-full"
                type="button"
                onPress={() => {
                  setSourceDialogOpen(false);
                  cameraInputRef.current?.click();
                }}
              >
                گرفتن عکس
              </Button>
              <Button
                className="w-full"
                type="button"
                variant="secondary"
                onPress={() => {
                  setSourceDialogOpen(false);
                  fileInputRef.current?.click();
                }}
              >
                انتخاب عکس
              </Button>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
