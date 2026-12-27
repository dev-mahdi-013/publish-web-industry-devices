import { Button, Input, Label, Spinner, Switch, TextField, toast } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { sanitizeDigitsInput } from "@/lib/digits";
import { getErrorMessage } from "@/lib/http";
import { FormTextField } from "@/shared/components/FormTextField";
import { compressImageFile } from "@/shared/lib/compressImageFile";
import {
  updateFinancialCompanyRules,
  updateFinancialIdentityCodes,
  updateFinancialTownLogo,
  uploadFinancialTownLogo,
} from "../api/townInfo.api";
import { useTownInfo } from "../hooks/useTownInfo";

const EMPTY_IDENTITY = { registrationNumber: "", economicCode: "", nationalId: "" };
const MIN_DAYS = 1;
const MAX_DAYS = 365;

function requiredField(value: string) {
  return value.length === 0 ? "این فیلد را وارد کنید" : null;
}

function daysError(value: string) {
  if (value === "") return "این فیلد را وارد کنید";
  const days = Number(value);
  return days >= MIN_DAYS && days <= MAX_DAYS ? null : `عددی بین ${MIN_DAYS} تا ${MAX_DAYS} وارد کنید`;
}

export function FinancialTownInfoForm() {
  const { data: townInfo } = useTownInfo();
  const queryClient = useQueryClient();

  const [identity, setIdentity] = useState(EMPTY_IDENTITY);
  const [identityBaseline, setIdentityBaseline] = useState(EMPTY_IDENTITY);
  const [isAccessLimited, setAccessLimited] = useState(false);
  const [accessBaseline, setAccessBaseline] = useState(false);
  const [days, setDays] = useState("60");
  const [daysBaseline, setDaysBaseline] = useState("60");
  const [daysTouched, setDaysTouched] = useState(false);
  const [touched, setTouched] = useState({ registrationNumber: false, economicCode: false, nationalId: false });
  const [isSaving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUploadingLogo, setUploadingLogo] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!townInfo) return;
    const nextIdentity = {
      registrationNumber: townInfo.identityCodes?.regNumber ?? "",
      economicCode: townInfo.identityCodes?.economicCode ?? "",
      nationalId: townInfo.identityCodes?.nationalId ?? "",
    };
    const nextAccess = townInfo.companyRules?.exitPermit?.enabled ?? false;
    const nextDays = String(townInfo.companyRules?.exitPermit?.debtDaysThreshold ?? 60);
    setIdentity(nextIdentity);
    setIdentityBaseline(nextIdentity);
    setAccessLimited(nextAccess);
    setAccessBaseline(nextAccess);
    setDays(nextDays);
    setDaysBaseline(nextDays);
    setAvatarUrl(townInfo.logoUrl ?? null);
  }, [townInfo]);

  const errors = {
    registrationNumber: requiredField(identity.registrationNumber),
    economicCode: requiredField(identity.economicCode),
    nationalId: requiredField(identity.nationalId),
  };

  const isIdentityDirty =
    identity.registrationNumber !== identityBaseline.registrationNumber ||
    identity.economicCode !== identityBaseline.economicCode ||
    identity.nationalId !== identityBaseline.nationalId;
  const isSettingsDirty = isAccessLimited !== accessBaseline || days !== daysBaseline;
  const visibleDaysError = isAccessLimited && daysTouched ? daysError(days) : null;

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    setUploadingLogo(true);
    try {
      const compressed = await compressImageFile(file);
      setAvatarUrl(URL.createObjectURL(compressed));
      const imageId = await uploadFinancialTownLogo(compressed);
      if (imageId) await updateFinancialTownLogo(imageId);
      await queryClient.invalidateQueries({ queryKey: ["industry", "townInfo"] });
      toast.success("تصویر شرکت ذخیره شد");
    } catch (error) {
      setAvatarUrl(townInfo?.logoUrl ?? null);
      toast.danger(getErrorMessage(error, "آپلود تصویر انجام نشد"));
    } finally {
      setUploadingLogo(false);
    }
  };

  const saveIdentity = async () => {
    setTouched({ registrationNumber: true, economicCode: true, nationalId: true });
    if (errors.registrationNumber || errors.economicCode || errors.nationalId) return;
    setSaving(true);
    try {
      await updateFinancialIdentityCodes({
        regNumber: identity.registrationNumber,
        nationalId: identity.nationalId,
        economicCode: identity.economicCode,
      });
      toast.success("اطلاعات ثبتی هویتی ذخیره شد");
      setIdentityBaseline(identity);
    } catch (error) {
      toast.danger(getErrorMessage(error, "ذخیره اطلاعات ثبتی هویتی انجام نشد"));
    } finally {
      setSaving(false);
    }
  };

  const saveSettings = async () => {
    if (isAccessLimited && daysError(days)) {
      setDaysTouched(true);
      return;
    }
    setSaving(true);
    try {
      await updateFinancialCompanyRules({
        exitPermit: { enabled: isAccessLimited, debtDaysThreshold: Number(days) || 0 },
      });
      toast.success("تنظیمات ذخیره شد");
      setAccessBaseline(isAccessLimited);
      setDaysBaseline(days);
    } catch (error) {
      toast.danger(getErrorMessage(error, "ذخیره تنظیمات انجام نشد"));
    } finally {
      setSaving(false);
    }
  };

  const handleStepDays = (delta: number) => {
    if (!isAccessLimited) return;
    const current = parseInt(days, 10) || 0;
    setDays(String(Math.min(Math.max(current + delta, MIN_DAYS), MAX_DAYS)));
  };

  return (
    <div className="mx-auto flex w-full max-w-[854px] flex-col gap-8 pb-10" dir="rtl">
      <div className="relative size-24 self-end">
        <div className="size-full overflow-hidden rounded-full bg-[#D9D9D9]">
          {avatarUrl ? (
            <img
              alt="تصویر شهرک"
              className="size-full object-cover"
              src={avatarUrl}
              onError={() => setAvatarUrl(null)}
            />
          ) : (
            <div className="size-full bg-[#D9D9D9]" />
          )}
        </div>
        {isUploadingLogo && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white">
            <Spinner color="current" size="sm" />
          </div>
        )}
        <button
          aria-label="بارگذاری تصویر"
          className="absolute bottom-0 start-0 flex size-7 cursor-pointer items-center justify-center rounded-full bg-[#474747] text-white transition-colors hover:bg-[#3D3D3D] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isUploadingLogo}
          type="button"
          onClick={() => avatarInputRef.current?.click()}
        >
          <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
            <path d="M12 16V4M7 9l5-5 5 5M4 20h16" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <input ref={avatarInputRef} accept="image/*" className="hidden" type="file" onChange={handleAvatarChange} />
      </div>

      <section className="flex flex-col gap-4">
        <div className="mb-2 flex items-center gap-2">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-neutral-300" />
          <h2 className="shrink-0 text-base font-semibold text-neutral-700">اطلاعات ثبتی هویتی</h2>
          <span aria-hidden className="h-px flex-1 bg-neutral-200" />
        </div>

        <FormTextField
          error={touched.registrationNumber ? errors.registrationNumber : null}
          inputMode="numeric"
          label="شماره ثبت"
          maxLength={20}
          name="registrationNumber"
          value={identity.registrationNumber}
          onBlur={() => setTouched((prev) => ({ ...prev, registrationNumber: true }))}
          onChange={(value) =>
            setIdentity((prev) => ({ ...prev, registrationNumber: sanitizeDigitsInput(value) }))
          }
        />
        <FormTextField
          error={touched.economicCode ? errors.economicCode : null}
          inputMode="numeric"
          label="کد اقتصادی"
          maxLength={20}
          name="economicCode"
          value={identity.economicCode}
          onBlur={() => setTouched((prev) => ({ ...prev, economicCode: true }))}
          onChange={(value) =>
            setIdentity((prev) => ({ ...prev, economicCode: sanitizeDigitsInput(value) }))
          }
        />
        <FormTextField
          error={touched.nationalId ? errors.nationalId : null}
          inputMode="numeric"
          label="شناسه ملی"
          maxLength={20}
          name="nationalId"
          value={identity.nationalId}
          onBlur={() => setTouched((prev) => ({ ...prev, nationalId: true }))}
          onChange={(value) =>
            setIdentity((prev) => ({ ...prev, nationalId: sanitizeDigitsInput(value) }))
          }
        />

        <div className="flex justify-end pt-2">
          <Button
            className="h-10 min-w-[140px] rounded-full bg-(--dash-action) px-7 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            isDisabled={!isIdentityDirty || isSaving}
            type="button"
            onPress={saveIdentity}
          >
            ثبت تغییرات
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="mb-2 flex items-center gap-2">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-neutral-300" />
          <h2 className="shrink-0 text-base font-semibold text-neutral-700">تنظیمات</h2>
          <span aria-hidden className="h-px flex-1 bg-neutral-200" />
        </div>

        <div className="grid grid-cols-1 items-start gap-x-16 gap-y-6 md:grid-cols-2">
          <div className="flex min-h-10 items-center justify-between gap-3">
            <span className="text-sm font-medium text-[#18181B]">محدودیت دسترسی قبض خروج</span>
            <Switch
              aria-label="محدودیت دسترسی قبض خروج"
              className="group"
              isSelected={isAccessLimited}
              onChange={setAccessLimited}
            >
              <Switch.Content>
                <Switch.Control className="bg-[#E4E4E7] group-data-[selected=true]:bg-[#0088FF]">
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Content>
            </Switch>
          </div>

          <div className="flex w-full flex-col gap-2">
            <TextField
              aria-label="تعداد روزها"
              className="flex flex-row items-center justify-between gap-4"
              isDisabled={!isAccessLimited}
              isInvalid={!!visibleDaysError}
              value={days}
              onBlur={() => setDaysTouched(true)}
              onChange={(value) => setDays(sanitizeDigitsInput(value))}
            >
              <Label
                className={`text-sm font-medium transition-colors ${
                  isAccessLimited ? "text-[#18181B]" : "text-[#A3A3A3]"
                }`}
              >
                تعداد روزها
              </Label>
              <div className="flex flex-1 flex-col gap-1">
                <div className="relative flex items-center">
                  <Input
                    className={`h-[27px] w-full rounded-lg border px-2.5 pe-9 ps-9 text-left text-sm font-normal shadow-(--field-shadow) transition-colors placeholder:text-[#A3A3A3] !outline-none focus:!outline-none focus-visible:!outline-none !ring-0 focus:!ring-0 focus-visible:!ring-0 ${
                      visibleDaysError
                        ? "!border-red-500 focus:!border-red-500 focus-visible:!border-red-500"
                        : "!border-transparent focus:!border-transparent focus-visible:!border-transparent"
                    } ${
                      isAccessLimited
                        ? "bg-white text-[#71717A]"
                        : "cursor-not-allowed bg-(--field-muted) text-[#C4C4C4] opacity-60"
                    }`}
                    inputMode="numeric"
                    maxLength={3}
                  />
                  <span
                    className={`pointer-events-none absolute end-2.5 text-sm ${
                      isAccessLimited ? "text-[#71717A]" : "text-[#C4C4C4]"
                    }`}
                  >
                    روز
                  </span>
                  <div className="absolute start-2.5 top-0 bottom-0 flex w-3 items-center">
                    <svg
                      aria-hidden
                      className={`pointer-events-none size-3 ${isAccessLimited ? "text-[#71717A]" : "text-[#C4C4C4]"}`}
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      viewBox="0 0 12 12"
                    >
                      <path d="M3 4.5L6 1.5L9 4.5" />
                      <path d="M3 7.5L6 10.5L9 7.5" />
                    </svg>
                    <button
                      aria-label="افزایش"
                      className="absolute inset-x-0 top-0 h-1/2 disabled:cursor-not-allowed"
                      disabled={!isAccessLimited}
                      type="button"
                      onClick={() => handleStepDays(1)}
                    />
                    <button
                      aria-label="کاهش"
                      className="absolute inset-x-0 bottom-0 h-1/2 disabled:cursor-not-allowed"
                      disabled={!isAccessLimited}
                      type="button"
                      onClick={() => handleStepDays(-1)}
                    />
                  </div>
                </div>

                {visibleDaysError && <p className="text-xs text-red-500">{visibleDaysError}</p>}
              </div>
            </TextField>

            <p className="text-[11px] leading-5 text-[#A3A3A3]">
              واحدهایی که بدهی‌شان از این تعداد روز بیشتر شود، به‌صورت خودکار از صدور قبض محدود می‌شوند.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            className="h-10 min-w-[140px] rounded-full bg-(--dash-action) px-7 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            isDisabled={!isSettingsDirty || isSaving}
            type="button"
            onPress={saveSettings}
          >
            ثبت تغییرات
          </Button>
        </div>
      </section>
    </div>
  );
}
