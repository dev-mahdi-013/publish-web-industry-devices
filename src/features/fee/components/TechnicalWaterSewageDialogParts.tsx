import { CheckIcon } from "@solar-icons/react/linear/check";
import { Button, Checkbox, Spinner } from "@heroui/react";
import { useRef } from "react";
import { formatAmount } from "@/features/contracts/data";
import {
  FileChip,
  formatFileSize,
  toFileExt,
} from "@/features/office-automation/components/FileChip";
import { cn } from "@/lib/cn";
import { FormTextField } from "@/shared/components/FormTextField";
import type { TechnicalLandOptionBranch } from "../api/technical-water-sewage.api";

export function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 px-1.5 py-2.5 min-[640px]:px-3">
      <span className="text-center text-[10px] text-(--dash-muted) min-[640px]:text-[11px]">{label}</span>
      <span className="text-center text-[12px] font-medium break-words text-(--dash-ink) min-[640px]:text-sm">{value}</span>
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
  fileName,
  fileSize,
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
  fileName: string;
  fileSize: number;
  isUploadingImage: boolean;
  isDownloadingImage: boolean;
  onPickImage: (file: File | undefined) => void;
  onDownloadImage: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const needsManual = resetMeter || brokenMeter;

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
        value={meterNumber}
        onChange={(value) => onMeterNumberChange(value.replace(/[^0-9]/g, ""))}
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
          value={manualUsage}
          onChange={(value) => onManualUsageChange(value.replace(/[^0-9]/g, ""))}
        />
      )}

      <div className="mb-2 flex flex-col gap-2 ms-[2px] me-[2px]">
        {imageId !== "" && (
          <FileChip
            file={{
              name: fileName || imageId,
              size: fileSize > 0 ? formatFileSize(fileSize) : "",
              ext: toFileExt(fileName || imageId),
            }}
            isLoading={isDownloadingImage}
            variant="card"
            onDownload={onDownloadImage}
          />
        )}
        <Button
          className="flex h-auto min-h-[76px] w-full items-center justify-center gap-5 rounded-[16px] bg-(--dash-track) px-4 py-4 hover:bg-(--dash-track)"
          isDisabled={isUploadingImage}
          variant="ghost"
          onPress={() => fileInputRef.current?.click()}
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
            onPickImage(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
