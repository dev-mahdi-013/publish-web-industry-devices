
import { Button, Form, Input, Label, Spinner, Switch, TextField } from "@heroui/react";
import { FormTextField } from "@/shared/components/FormTextField";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTownInfo } from "../hooks/useTownInfo";
import {
  updateCommWays,
  updateCompanyRules,
  updateIdentityCodes,
  uploadTownLogo,
  updateTownLogo,
} from "../api/townInfo.api";
import { toast } from "@heroui/react";
import { compressImageFile } from "@/shared/lib/compressImageFile";
import { getErrorMessage } from "@/lib/http";
import { isValidPhone } from "@/lib/phone";
import { usePhoneField } from "@/shared/hooks/usePhoneField";
import { sanitizeDigitsInput } from "@/lib/digits";

const pillButtonClassName =
  "h-10 min-w-[140px] rounded-full bg-[#0088FF] hover:bg-[#0077EE] px-7 text-xs font-medium text-white shadow-none transition-all";

const REQUIRED_MESSAGE = "این فیلد را وارد کنید";
const MIN_ADDRESS_LENGTH = 3;
const POSTAL_CODE_LENGTH = 10;
const MIN_DAYS = 1;
const MAX_DAYS = 365;

function useFieldErrors<K extends string>(keys: readonly K[]) {
  const [isSubmitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Record<K, boolean>>(
    () => Object.fromEntries(keys.map((key) => [key, false])) as Record<K, boolean>,
  );

  const markTouched = (key: K) => setTouched((prev) => ({ ...prev, [key]: true }));
  const shouldShow = (key: K) => isSubmitted || touched[key];

  return { isSubmitted, setSubmitted, markTouched, shouldShow };
}

type InfoFieldProps = {
  label: string;
  value: string;
  placeholder?: string;
  error: string | null;
  inputMode?: "numeric" | "text";
  maxLength?: number;
  center?: boolean;
  ltr?: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
};

function InfoField({
  label,
  value,
  placeholder,
  error,
  inputMode,
  maxLength,
  center,
  ltr,
  onChange,
  onBlur,
}: InfoFieldProps) {
  return (
    <FormTextField
      autoComplete="off"
      className={center ? "text-center font-mono" : undefined}
      error={error}
      inputMode={inputMode}
      label={label}
      ltr={ltr}
      maxLength={maxLength}
      placeholder={placeholder}
      value={value}
      onBlur={onBlur}
      onChange={onChange}
    />
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <span aria-hidden className="size-2 shrink-0 rounded-full bg-neutral-300" />
      <h2 className="shrink-0 text-base font-semibold text-neutral-700">{children}</h2>
      <span aria-hidden className="h-px flex-1 bg-neutral-200" />
    </div>
  );
}

type IdentityValues = { registrationNumber: string; economicCode: string; nationalId: string };
type ContactValues = { address: string; phone: string; postalCode: string };

const IDENTITY_KEYS = ["registrationNumber", "economicCode", "nationalId"] as const;
const CONTACT_KEYS = ["address", "phone", "postalCode"] as const;

function requiredDigits(value: string) {
  return value.length === 0 ? REQUIRED_MESSAGE : null;
}

function addressError(value: string) {
  const length = value.trim().length;
  if (length === 0) return REQUIRED_MESSAGE;
  return length >= MIN_ADDRESS_LENGTH ? null : "نشانی را کامل وارد کنید";
}

function daysError(value: string) {
  if (value === "") return REQUIRED_MESSAGE;
  const days = Number(value);
  return days >= MIN_DAYS && days <= MAX_DAYS ? null : `عددی بین ${MIN_DAYS} تا ${MAX_DAYS} وارد کنید`;
}

export function TownInfoForm() {
  const { data: townInfo } = useTownInfo();
  const queryClient = useQueryClient();

  const [identity, setIdentity] = useState<IdentityValues>({
    registrationNumber: "",
    economicCode: "",
    nationalId: "",
  });
  const [identityBaseline, setIdentityBaseline] = useState<IdentityValues>({
    registrationNumber: "",
    economicCode: "",
    nationalId: "",
  });
  const [contact, setContact] = useState<ContactValues>({ address: "", phone: "", postalCode: "" });
  const [contactBaseline, setContactBaseline] = useState<ContactValues>({ address: "", phone: "", postalCode: "" });
  // The phone field shows the «XXXX XXX XXXX» groups while the form keeps the digits.
  const phoneField = usePhoneField(contact.phone, (phone) =>
    setContact((prev) => ({ ...prev, phone })),
  );
  const [isAccessLimited, setAccessLimited] = useState(false);
  const [accessBaseline, setAccessBaseline] = useState(false);
  const [days, setDays] = useState("");
  const [daysBaseline, setDaysBaseline] = useState("");
  const [daysTouched, setDaysTouched] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isSaving, setSaving] = useState(false);
  // The upload is two requests (file, then town), so the avatar shows a spinner meanwhile.
  const [isUploadingLogo, setUploadingLogo] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!townInfo) return;
    const nextIdentity = {
      registrationNumber: townInfo.identityCodes?.regNumber ?? "",
      economicCode: townInfo.identityCodes?.economicCode ?? "",
      nationalId: townInfo.identityCodes?.nationalId ?? "",
    };
    const nextContact = {
      address: townInfo.communicationWays?.address ?? "",
      phone: townInfo.communicationWays?.tell ?? "",
      postalCode: townInfo.communicationWays?.postalCode ?? "",
    };
    const nextAccess = townInfo.companyRules?.exitPermit?.enabled ?? false;
    const nextDays = String(townInfo.companyRules?.exitPermit?.debtDaysThreshold ?? 60);
    setIdentity(nextIdentity);
    setIdentityBaseline(nextIdentity);
    setContact(nextContact);
    setContactBaseline(nextContact);
    setAccessLimited(nextAccess);
    setAccessBaseline(nextAccess);
    setDays(nextDays);
    setDaysBaseline(nextDays);
    // The logo is a published file, so the saved one shows as soon as the town is read.
    setAvatarUrl(townInfo.logoUrl ?? null);
  }, [townInfo]);

  const identityFields = useFieldErrors(IDENTITY_KEYS);
  const contactFields = useFieldErrors(CONTACT_KEYS);

  const identityErrors = {
    registrationNumber: requiredDigits(identity.registrationNumber),
    economicCode: requiredDigits(identity.economicCode),
    nationalId: requiredDigits(identity.nationalId),
  };
  const contactErrors = {
    address: addressError(contact.address),
    phone: !contact.phone ? REQUIRED_MESSAGE : isValidPhone(contact.phone) ? null : "شماره تماس معتبر نیست",
    postalCode:
      contact.postalCode.length === 0
        ? REQUIRED_MESSAGE
        : contact.postalCode.length === POSTAL_CODE_LENGTH
          ? null
          : `کد پستی باید ${POSTAL_CODE_LENGTH} رقمی باشد`,
  };

  const visibleDaysError = isAccessLimited && daysTouched ? daysError(days) : null;

  // A section's save button stays disabled until one of its fields actually changes.
  const identityDirty =
    identity.registrationNumber !== identityBaseline.registrationNumber ||
    identity.economicCode !== identityBaseline.economicCode ||
    identity.nationalId !== identityBaseline.nationalId;
  const contactDirty =
    contact.address !== contactBaseline.address ||
    contact.phone !== contactBaseline.phone ||
    contact.postalCode !== contactBaseline.postalCode;
  const settingsDirty =
    isAccessLimited !== accessBaseline || days !== daysBaseline;

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    setUploadingLogo(true);
    try {
      const compressed = await compressImageFile(file);
      setAvatarUrl(URL.createObjectURL(compressed));
      const imageId = await uploadTownLogo(compressed);
      if (imageId) await updateTownLogo(imageId);
      // Reading the town again brings the new logo (and its fresh `t`) into the avatar.
      await queryClient.invalidateQueries({ queryKey: ["industry", "townInfo"] });
      toast.success("تصویر شرکت ذخیره شد");
    } catch (error) {
      setAvatarUrl(townInfo?.logoUrl ?? null);
      toast.danger(getErrorMessage(error, "آپلود تصویر انجام نشد"));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleStepDays = (delta: number) => {
    if (!isAccessLimited) return;
    const current = parseInt(days, 10) || 0;
    const next = Math.min(Math.max(current + delta, MIN_DAYS), MAX_DAYS);
    setDays(String(next));
  };

  return (
    <div className="mx-auto flex w-full max-w-[854px] flex-col gap-8 pb-10" dir="rtl">
      {/* بخش آواتار */}
      <div className="relative size-24 self-end">
        <div className="size-full overflow-hidden rounded-full bg-[#D9D9D9]">
          {avatarUrl ? (
            <img
              alt="تصویر پروفایل"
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
            <Spinner size="sm" color="current" />
          </div>
        )}
        <button
          aria-label="بارگذاری تصویر"
          className="absolute bottom-0 start-0 flex size-7 cursor-pointer items-center justify-center rounded-full bg-[#474747] text-white shadow transition-colors hover:bg-[#3D3D3D] disabled:cursor-not-allowed disabled:opacity-60"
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

      {/* ستون‌های اطلاعات ثبت هویتی و تماس */}
      <div className="grid grid-cols-1 items-start gap-x-16 gap-y-10 md:grid-cols-2">
        <Form
          className="flex flex-col gap-4"
          validationBehavior="aria"
          onSubmit={async (e) => {
            e.preventDefault();
            identityFields.setSubmitted(true);
            if (identityErrors.registrationNumber || identityErrors.economicCode || identityErrors.nationalId) return;
            setSaving(true);
            try {
              await updateIdentityCodes({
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
          }}
        >
          <SectionTitle>اطلاعات ثبتی هویتی</SectionTitle>
          <InfoField
            error={identityFields.shouldShow("registrationNumber") ? identityErrors.registrationNumber : null}
            inputMode="numeric"
            label="شماره ثبت"
            maxLength={20}
            value={identity.registrationNumber}
            onBlur={() => identityFields.markTouched("registrationNumber")}
            onChange={(value) =>
              setIdentity((prev) => ({ ...prev, registrationNumber: sanitizeDigitsInput(value) }))
            }
          />
          <InfoField
            error={identityFields.shouldShow("economicCode") ? identityErrors.economicCode : null}
            inputMode="numeric"
            label="کد اقتصادی"
            maxLength={20}
            value={identity.economicCode}
            onBlur={() => identityFields.markTouched("economicCode")}
            onChange={(value) => setIdentity((prev) => ({ ...prev, economicCode: sanitizeDigitsInput(value) }))}
          />
          <InfoField
            error={identityFields.shouldShow("nationalId") ? identityErrors.nationalId : null}
            inputMode="numeric"
            label="شناسه ملی"
            maxLength={20}
            value={identity.nationalId}
            onBlur={() => identityFields.markTouched("nationalId")}
            onChange={(value) => setIdentity((prev) => ({ ...prev, nationalId: sanitizeDigitsInput(value) }))}
          />
          <div className="flex justify-end pt-2">
            <Button className={pillButtonClassName} isDisabled={!identityDirty || isSaving} type="submit">
              ثبت تغییرات
            </Button>
          </div>
        </Form>

        <Form
          className="flex flex-col gap-4"
          validationBehavior="aria"
          onSubmit={async (e) => {
            e.preventDefault();
            contactFields.setSubmitted(true);
            if (contactErrors.address || contactErrors.phone || contactErrors.postalCode) return;
            setSaving(true);
            try {
              await updateCommWays({
                postalCode: contact.postalCode,
                address: contact.address,
                tell: contact.phone,
              });
              toast.success("نشانی و تماس ذخیره شد");
              setContactBaseline(contact);
            } catch (error) {
              toast.danger(getErrorMessage(error, "ذخیره نشانی و تماس انجام نشد"));
            } finally {
              setSaving(false);
            }
          }}
        >
          <SectionTitle>نشانی و تماس</SectionTitle>
          <InfoField
            error={contactFields.shouldShow("address") ? contactErrors.address : null}
            label="آدرس"
            value={contact.address}
            onBlur={() => contactFields.markTouched("address")}
            onChange={(value) => setContact((prev) => ({ ...prev, address: value }))}
          />
          <InfoField
            error={contactFields.shouldShow("phone") ? contactErrors.phone : null}
            inputMode="numeric"
            label="شماره تماس"
            ltr
            maxLength={13}
            placeholder=""
            value={phoneField.value}
            onBlur={() => contactFields.markTouched("phone")}
            onChange={phoneField.onChange}
          />
          <InfoField
            error={contactFields.shouldShow("postalCode") ? contactErrors.postalCode : null}
            inputMode="numeric"
            label="کد پستی"
            ltr
            maxLength={POSTAL_CODE_LENGTH}
            value={contact.postalCode}
            onBlur={() => contactFields.markTouched("postalCode")}
            onChange={(value) => setContact((prev) => ({ ...prev, postalCode: sanitizeDigitsInput(value) }))}
          />
          <div className="flex justify-end pt-2">
            <Button className={pillButtonClassName} isDisabled={!contactDirty || isSaving} type="submit">
              ثبت تغییرات
            </Button>
          </div>
        </Form>
      </div>

      {/* بخش تنظیمات */}
      <section className="flex flex-col gap-4 pt-2">
        <SectionTitle>تنظیمات</SectionTitle>

        {/* Two columns, like «اطلاعات ثبتی هویتی» and «نشانی و تماس». */}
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
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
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
            className={pillButtonClassName}
            isDisabled={!settingsDirty || isSaving}
            type="button"
            onClick={async () => {
              if (isAccessLimited && daysError(days)) {
                toast.danger(daysError(days) as string);
                return;
              }
              setSaving(true);
              try {
                await updateCompanyRules({
                  exitPermit: {
                    enabled: isAccessLimited,
                    debtDaysThreshold: Number(days) || 0,
                  },
                });
                toast.success("تنظیمات ذخیره شد");
                setAccessBaseline(isAccessLimited);
                setDaysBaseline(days);
              } catch (error) {
                toast.danger(getErrorMessage(error, "ذخیره تنظیمات انجام نشد"));
              } finally {
                setSaving(false);
              }
            }}
          >
            ثبت تغییرات
          </Button>
        </div>
      </section>
    </div>
  );
}
