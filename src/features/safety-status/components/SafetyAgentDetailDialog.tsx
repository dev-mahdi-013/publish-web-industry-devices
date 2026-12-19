import { useEffect, useState, type ReactNode } from "react";
import { Button, I18nProvider, Modal, Slider, toast } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { CloseIcon } from "@solar-icons/react/linear/close";
import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import checkIconUrl from "@/assets/images/icons/check-2.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import disabledCheckIconUrl from "@/assets/images/icons/disabled-check.svg";
import { formatJalali } from "@/lib/date";
import { ApiError, getErrorMessage } from "@/lib/http";
import { fromEpoch } from "@/lib/industry-http";
import { useSessionStore } from "@/features/auth/stores/session.store";
import { SearchableComboboxField } from "@/shared/components/SearchableComboboxField";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { buildEmptySafetyChecklist, buildSafetyChecklist, fetchSafetyRequests, fetchSafetyRows } from "../api/safety.api";
import {
  buildSafetyForm,
  getSafetyLevel,
  type SafetyChecklistSection,
  type SafetyRow,
} from "../data";
import { useSafetyDetail, useSubmitSafetyState } from "../hooks/useSafetyStatus";
import { SafetyAgentMaterialsSection } from "./SafetyAgentMaterialsSection";

function SectionTitle({ children }: { children: string }) {
  return (
    <span className="mb-2 flex items-center gap-2 text-sm leading-none text-(--dash-muted)">
      <span className="size-1 self-center rounded-full bg-(--dash-muted-faint)" />
      {children}
    </span>
  );
}

function InfoField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-micro font-medium text-(--dash-muted)">{label}</span>
      <div className="text-sm font-medium text-(--dash-ink)">{children}</div>
    </div>
  );
}

function DateChip({ icon, value }: { icon: string; value: string }) {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-[22px] bg-(--dash-meta-chip) px-2 text-xs whitespace-nowrap text-(--dash-text)">
      <img alt="" aria-hidden className="size-3" src={icon} />
      <span className="pt-[4px] tabular-nums leading-none" dir="ltr">
        {value}
      </span>
    </span>
  );
}

function NoteField({
  value,
  editable,
  onChange,
}: {
  value: string;
  editable: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2" dir="rtl">
      <span className="text-xs font-medium text-(--dash-muted)">یادداشت مأمور</span>
      {editable ? (
        <textarea
          aria-label="یادداشت مأمور"
          className="min-h-[46px] w-full resize-none rounded-[11px] bg-white px-3 py-2.5 text-right text-sm font-medium text-(--dash-ink) outline-none placeholder:text-(--dash-muted)"
          placeholder="یادداشت مأمور"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <div className="min-h-[46px] rounded-[11px] bg-white px-3 py-2.5 text-right text-sm font-medium whitespace-pre-wrap text-(--dash-ink)">
          {value.trim() === "" ? "——" : value}
        </div>
      )}
    </div>
  );
}

/** «وضعیت ایمنی»: label, level text with the percentage and the bar. */
function ScoreBlock({ score, isNew }: { score: number | null; isNew: boolean }) {
  const level = isNew
    ? { label: "کم خطر و تا حدی ایمن", color: "var(--dash-safety-high)" }
    : getSafetyLevel(score);
  const value = isNew ? 0 : score;

  return (
    <div className="flex flex-col gap-1.5" dir="rtl">
      <span className="text-xs font-medium text-(--dash-safety-label)">وضعیت ایمنی</span>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm leading-5 font-medium text-(--dash-ink)">{level.label}</span>
        <span className="text-base leading-5 font-medium text-(--dash-safety-percent)" dir="ltr">
          {value === null ? "-" : `${value}%`}
        </span>
      </div>
      <span className="relative h-5 w-full overflow-hidden rounded-full bg-(--dash-safety-track)" dir="ltr">
        {value !== null && (
          <span
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ width: `${value}%`, backgroundColor: level.color }}
          />
        )}
      </span>
    </div>
  );
}

/** «رده پر خطر»: read-only bar, or a 1..5 slider while editing. */
function DangerRankBlock({
  value,
  editable,
  onChange,
}: {
  value: number;
  editable: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5" dir="rtl">
      {/* Same size as «خطر بالا»; the hidden row keeps the bar on the score bar line. */}
      <span aria-hidden className="invisible text-xs font-medium">رده پر خطر</span>
      <div className='flex items-center justify-between gap-3'>
        <span className="text-sm leading-5 font-medium text-(--dash-ink)">رده پر خطر</span>
        <span className="text-sm leading-5 font-medium text-(--dash-ink)">{value} از 5</span>
      </div>
      {editable ? (
        <div className="w-full" dir="ltr">
          {/* The slider is always left-to-right, like the score bar; the app locale is RTL. */}
          <I18nProvider locale="en-US">
            <Slider
              aria-label="رده پر خطر"
              className="!gap-0 w-full"
              style={{ paddingLeft: value === 1 ? 14 : 0, paddingRight: value === 5 ? 14 : 0 }}
              maxValue={5}
              minValue={1}
              step={1}
              value={value}
              onChange={(next) => onChange(clampRank(Number(Array.isArray(next) ? next[0] : next)))}
            >
              <Slider.Track className="!h-5 !rounded-full !border-x-0 !bg-(--dash-safety-track)">
                <Slider.Marks
                  aria-hidden
                  className="pointer-events-none absolute inset-x-3 inset-y-0 z-[1] flex items-center justify-between"
                >
                  {[0, 1, 2, 3, 4].map((dot) => (
                    <span key={dot} className="size-1 rounded-full bg-white/35" />
                  ))}
                </Slider.Marks>
                <Slider.Fill className="!rounded-full !bg-(--dash-action)" />
                <Slider.Thumb className="!bg-(--dash-action)" />
              </Slider.Track>
            </Slider>
          </I18nProvider>
        </div>
      ) : (
        <span
          className="relative block h-5 w-full overflow-hidden rounded-full bg-(--dash-safety-track)"
          dir="ltr"
        >
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-(--dash-action)"
            style={{ width: `${(Math.min(Math.max(value, 1), 5) / 5) * 100}%` }}
          />
        </span>
      )}
    </div>
  );
}

/** Red cross shown inside the checkbox of a failed item. */
function CrossMark() {
  return (
    <svg aria-hidden fill="none" height="8" viewBox="0 0 12 12" width="8">
      <path d="m2 2 8 8m0-8-8 8" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" />
    </svg>
  );
}

function ChecklistSectionRow({
  section,
  editable,
  onToggle,
}: {
  section: SafetyChecklistSection;
  editable: boolean;
  onToggle: (itemIndex: number) => void;
}) {
  const isEnabled = section.isEnabled !== false;

  return (
    <div className="flex flex-col gap-1.5" dir="rtl">
      <SectionTitle>{section.title}</SectionTitle>
      {section.items.map((item, itemIndex) => {
        // Only rows that exist in the backend form (they have keys) can be edited and saved.
        const canEditItem = editable && isEnabled && Boolean(section.key && item.key);
        return (
        <div
          key={`${item.question}-${itemIndex}`}
          aria-checked={isEnabled && item.isPassed}
          aria-disabled={!isEnabled}
          aria-readonly={!canEditItem}
          className={`flex min-h-[35px] w-full items-start justify-start gap-2.5 rounded-[22px] pt-2 pb-1.5 ps-3 pe-8 text-right outline-none ${
            isEnabled
              ? item.isPassed
                ? "bg-(--dash-success-checklist)"
                : "bg-(--dash-danger-checklist)"
              : "bg-[#E9E9E9]"
          } ${canEditItem ? "cursor-pointer" : ""}`}
          dir="rtl"
          role="checkbox"
          onClick={canEditItem ? () => onToggle(itemIndex) : undefined}
        >
          <span
            className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[6px] border text-white ${
              isEnabled
                ? item.isPassed
                  ? "border-(--dash-checklist-pass) bg-(--dash-checklist-pass)"
                  : "border-(--dash-checklist-fail) bg-(--dash-checklist-fail)"
                : "border-[#AEAEB2] bg-[#AEAEB2]"
            }`}
          >
            {isEnabled ? (
              item.isPassed ? (
                <img alt="" aria-hidden className="size-3" src={checkIconUrl} />
              ) : (
                <CrossMark />
              )
            ) : (
              <img alt="" aria-hidden className="size-2" src={disabledCheckIconUrl} />
            )}
          </span>
          <span
            className={`min-w-0 flex-1 text-right text-xs leading-5 ${isEnabled ? "text-(--dash-text)" : "text-(--dash-muted)"}`}
          >
            {item.question}
          </span>
        </div>
        );
      })}
    </div>
  );
}

function clampRank(value: number | undefined) {
  return Math.min(Math.max(value ?? 1, 1), 5);
}

/** Empty row used by the add mode, so the dialog can open before any row is picked. */
const NEW_SAFETY_ROW: SafetyRow = {
  id: 0,
  companyCode: "",
  company: "",
  inspector: "",
  inspectionDate: "",
  inspectionTime: "",
  score: null,
  note: "",
  checklist: [],
};

/** «جزئیات وضعیت ایمنی» for the safety agent: view, edit and new-record states of its design. */
export function SafetyAgentDetailDialog({
  row,
  onOpenChange,
  forceNew = false,
  companySource = "companies",
}: {
  row: SafetyRow | null;
  onOpenChange: (isOpen: boolean) => void;
  forceNew?: boolean;
  companySource?: "companies" | "requests";
}) {
    const {
    detail,
    isLoading: detailIsLoading,
    isError: detailIsError,
    error: detailError,
  } = useSafetyDetail(row?.companyId, row?.landId, row !== null && !forceNew, "safety");
  // In add mode the detail is not fetched, so never show the loading spinner.
  const isLoading = !forceNew && detailIsLoading;
  const isError = !forceNew && detailIsError;
  const error = forceNew ? null : detailError;
  const submitSafety = useSubmitSafetyState();
  // Add mode: the company the new record is for, searched like the «ارسال به شرکت» picker.
  const roleId = useSessionStore((state) => state.activeRoleId);
  const [companySearch, setCompanySearch] = useState("");
  const [pickedCompany, setPickedCompany] = useState("");
  // Name of the picked company: the search list clears after a pick, so the label cannot be looked up again.
  const [pickedCompanyLabel, setPickedCompanyLabel] = useState("");
  const delayedCompanySearch = useDebouncedValue(companySearch.trim());
  const debouncedCompanyQuery = companySearch.trim() === "" ? "" : delayedCompanySearch;
  const companySearchResult = useQuery({
    queryKey: ["industry", "safety-add-companies", companySource, roleId, debouncedCompanyQuery],
    queryFn: () =>
      companySource === "requests"
        ? fetchSafetyRequests(1, debouncedCompanyQuery)
        : fetchSafetyRows(1, debouncedCompanyQuery, "safety"),
    enabled: forceNew && debouncedCompanyQuery.trim().length >= 3,
  });
  const companyResults =
    forceNew && debouncedCompanyQuery.trim().length >= 3
      ? (companySearchResult.data?.items ?? [])
      : [];
  const companyOptionsBase = companyResults
    .filter((item) => item.companyId)
    .map((item) => ({
      value: `${item.companyId}|${item.landId ?? item.companyId}`,
      label: `${item.company} (${item.companyCode})`,
    }));
  const companySelectedOptions =
    pickedCompany && !companyOptionsBase.some((option) => option.value === pickedCompany)
      ? [...companyOptionsBase, { value: pickedCompany, label: pickedCompanyLabel || (pickedCompany.split("|")[0] ?? pickedCompany) }]
      : companyOptionsBase;
  const companySearchObj = {
    options: companyOptionsBase,
    isSearching: companySearchResult.isFetching,
    emptyMessage:
      companySearch.trim().length > 0 && companySearch.trim().length < 3
        ? "حداقل ۳ کاراکتر وارد کنید"
        : "شرکتی پیدا نشد",
    onQueryChange: (query: string) => setCompanySearch(query),
  };
  const [pickedCompanyId = "", pickedLandId = ""] = pickedCompany.split("|");
    // `readSafety` answers 404 for a company that was never reviewed: its details are a new record.
  // `forceNew` (opened from the «افزودن» button) also shows the add/new state.
  const isNew = forceNew || (isError && error instanceof ApiError && error.status === 404);

  const [mode, setMode] = useState<"view" | "edit">("view");
  const [note, setNote] = useState("");
  const [dangerRank, setDangerRank] = useState(1);
  const [checklist, setChecklist] = useState<SafetyChecklistSection[]>([]);

  const baseRow: SafetyRow | null = row ?? (forceNew ? NEW_SAFETY_ROW : null);
  const effectiveRow: SafetyRow | null = baseRow
    ? {
        ...baseRow,
        company: detail?.companyName ?? baseRow.company,
        companyCode: detail?.landCodeId ?? baseRow.companyCode,
        inspector: detail?.reviewerName ?? baseRow.inspector,
        inspectionDate: detail?.reviewedDate
          ? formatJalali(fromEpoch(detail.reviewedDate))
          : baseRow.inspectionDate,
        inspectionTime: detail?.reviewedDate
          ? new Date(fromEpoch(detail.reviewedDate)!).toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : baseRow.inspectionTime,
        score: detail?.safetyRate ?? baseRow.score,
        note: detail?.description ?? baseRow.note,
        checklist: detail?.safetyForm
          ? buildSafetyChecklist(detail.safetyForm)
          : baseRow.checklist,
      }
    : null;

  // A new row starts in view mode; the record load fills the editable fields.
  useEffect(() => {
    setMode("view");
  }, [row?.id]);

    useEffect(() => {
    if (forceNew) {
      setNote("");
      setDangerRank(1);
      setChecklist(buildEmptySafetyChecklist());
      setPickedCompany("");
      setCompanySearch("");
    } else if (detail) {
      setNote(detail.description ?? "");
      setDangerRank(clampRank(detail.dangerRank));
      setChecklist(buildSafetyChecklist(detail.safetyForm));
    } else if (isNew) {
      setNote("");
      setDangerRank(1);
      setChecklist(buildEmptySafetyChecklist());
    }
  }, [detail, isNew, forceNew]);


  const isEditing = isNew || mode === "edit";

  const toggleItem = (sectionIndex: number, itemIndex: number) => {
    setChecklist((previous) =>
      previous.map((section, index) =>
        index === sectionIndex
          ? {
              ...section,
              items: section.items.map((item, itemIdx) =>
                itemIdx === itemIndex ? { ...item, isPassed: !item.isPassed } : item,
              ),
            }
          : section,
      ),
    );
  };

  const cancelEdit = () => {
    setNote(detail?.description ?? "");
    setDangerRank(clampRank(detail?.dangerRank));
    setChecklist(
      detail?.safetyForm ? buildSafetyChecklist(detail.safetyForm) : buildEmptySafetyChecklist(),
    );
    setMode("view");
  };

    const submitRecord = async () => {
    const companyId = forceNew ? pickedCompanyId : row?.companyId;
    const landId = forceNew ? pickedLandId || pickedCompanyId : (row?.landId ?? row?.companyId);
    if (!companyId) {
      toast.danger("ابتدا شرکت را انتخاب کنید");
      return;
    }
    try {
      await submitSafety.mutateAsync({
        companyId,
        landId: landId ?? companyId,
        description: note,
        dangerRank,
        safetyForm: buildSafetyForm(checklist),
      });

      setMode("view");
    } catch {
      // The mutation hook shows the error toast.
    }
  };

  // The company shown in the «ارسال به شرکت» picker: the picked one for a new record,
  // otherwise the company of the record being viewed or edited (pre-selected, not changeable).
  const existingCompanyValue = row?.companyId ? `${row.companyId}|${row.landId ?? row.companyId}` : "";
  const existingCompanyLabel = row
    ? `${effectiveRow?.company ?? row.company} (${effectiveRow?.companyCode ?? row.companyCode})`
    : "";
  const activeCompanyValue = forceNew ? pickedCompany : existingCompanyValue;
  const activeCompanyLabel = forceNew ? pickedCompanyLabel : existingCompanyLabel;
  const activeCompanyOptions = forceNew
    ? companySelectedOptions
    : existingCompanyValue
      ? [{ value: existingCompanyValue, label: existingCompanyLabel }]
      : [];

  return (
    <Modal.Backdrop
      isOpen={row !== null || forceNew}
      variant="blur"
      onOpenChange={(isOpen) => {
        if (!isOpen) onOpenChange(false);
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="جزئیات وضعیت ایمنی"
          className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[930px] overflow-y-auto rounded-[26px] bg-(--dash-track) p-5 min-[640px]:p-7 lg:p-8"
          dir="rtl"
        >
          <Modal.CloseTrigger
            aria-label="بستن"
            className="start-auto end-4 top-4 flex size-6 min-h-0 min-w-0 items-center justify-center rounded-full bg-(--icon-button) p-0 text-(--dash-close-icon) hover:bg-(--icon-button-hover) min-[640px]:end-6 min-[640px]:top-6"
          >
            <CloseIcon className="size-3.5" />
          </Modal.CloseTrigger>

          <Modal.Body className="flex flex-col gap-6 p-0 text-start md:overflow-hidden" dir="rtl">
            {(forceNew || row?.companyId) && (
              <SafetyAgentMaterialsSection
                companyId={forceNew ? pickedCompanyId : (row?.companyId ?? "")}
                landId={forceNew ? pickedLandId || pickedCompanyId : (row?.landId ?? row?.companyId ?? "")}
                companyName={activeCompanyLabel.replace(/\s*\([^()]*\)\s*$/, "")}
                companyPicker={
                  <SearchableComboboxField
                    label="ارسال به شرکت"
                    placeholder="جستجوی شرکت"
                    className="w-full"
                    triggerClassName="!rounded-full text-xs"
                    menuClassName="gap-1.5"
                    optionClassName="rounded-full bg-(--field-muted) text-xs"
                    inputClassName="text-xs"
                    isDisabled={!forceNew}
                    value={activeCompanyValue}
                    options={activeCompanyOptions}
                    onChange={(value) => {
                      setPickedCompanyLabel(companyOptionsBase.find((option) => option.value === value)?.label ?? "");
                      setPickedCompany(value);
                      setCompanySearch("");
                    }}
                    search={companySearchObj}
                  />
                }
              />
            )}

            <div className="flex shrink-0 items-center justify-between gap-3 mt-2">
              <span className="flex items-center gap-2 text-sm leading-none font-medium text-(--dash-eyebrow)">
                <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
                جزئیات وضعیت ایمنی
              </span>

              {effectiveRow && !isLoading && !(isError && !isNew) && (
                <div className="flex items-center gap-2">
                  {isNew ? (
                    <Button
                      className="h-8 min-w-0 rounded-full bg-(--dash-action) px-5 text-xs text-white"
                      isDisabled={submitSafety.isPending}
                      size="sm"
                      variant="primary"
                      onPress={() => void submitRecord()}
                    >
                      ثبت
                    </Button>
                  ) : isEditing ? (
                    <>
                      <Button
                        className="h-8 min-w-0 rounded-full bg-(--dash-action) px-5 text-xs text-white transition-none!"
                        isDisabled={submitSafety.isPending}
                        size="sm"
                        variant="primary"
                        onPress={() => void submitRecord()}
                      >
                        تایید
                      </Button>
                      <Button
                        className="h-8 min-w-0 rounded-full bg-(--dash-safety-track) px-5 text-xs !text-(--dash-action) transition-none! hover:bg-(--dash-safety-track)"
                        isDisabled={submitSafety.isPending}
                        size="sm"
                        variant="secondary"
                        onPress={cancelEdit}
                      >
                        لغو
                      </Button>
                    </>
                  ) : (
                    <Button
                      className="h-8 min-w-0 rounded-full bg-(--dash-action) px-5 text-xs text-white transition-none!"
                      size="sm"
                      variant="primary"
                      onPress={() => setMode("edit")}
                    >
                      ویرایش
                    </Button>
                  )}
                </div>
              )}
            </div>

            {isLoading && row ? (
              <div className="flex items-center justify-center py-10">
                <span className="text-sm text-(--dash-muted)">در حال دریافت جزئیات...</span>
              </div>
            ) : isError && !isNew ? (
              <p className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-(--dash-muted)">
                {getErrorMessage(error, "دریافت جزئیات وضعیت ایمنی انجام نشد")}
              </p>
            ) : effectiveRow ? (
              <div className="flex flex-col gap-6 px-1 pt-2 md:min-h-0 md:flex-1 md:px-8 md:pt-2">
                {/* Header group: inspector, date/time and the note. */}
                <div className="flex shrink-0 flex-col gap-5">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-start md:gap-6" dir="rtl">
                    <InfoField label="نام مأمور">
                      <span>{isNew ? "-----" : effectiveRow.inspector}</span>
                    </InfoField>
                    <div className="flex flex-col gap-1">
                      <span className="flex w-full flex-col items-start gap-1 whitespace-nowrap md:-mt-0.5">
                        <DateChip
                          icon={calendarIconUrl}
                          value={isNew ? "--/--/--" : effectiveRow.inspectionDate}
                        />
                        <DateChip
                          icon={clockIconUrl}
                          value={isNew ? "--:--" : effectiveRow.inspectionTime}
                        />
                      </span>
                    </div>
                    <div className="md:self-end">
                      <NoteField editable={isNew || mode === "edit"} value={note} onChange={setNote} />
                    </div>
                  </div>

                  {/* Safety score (right) and danger rank (left), like the design. */}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-x-8" dir="rtl">
                    <ScoreBlock isNew={isNew} score={effectiveRow.score} />
                    <DangerRankBlock
                      editable={isEditing}
                      value={dangerRank}
                      onChange={(value) => setDangerRank(clampRank(value))}
                    />
                  </div>
                </div>

                {/* Checklist columns: right column first, then the left one. */}
                <div
                  className="grid grid-cols-1 gap-6 pt-2 md:min-h-0 md:flex-1 md:grid-cols-2 md:content-start md:gap-x-8 md:overflow-y-auto md:overscroll-contain md:pt-3 md:pe-2"
                  dir="ltr"
                >
                  {(["left", "right"] as const).map((side) => (
                    <div
                      key={side}
                      className={`flex flex-col gap-6 ${side === "right" ? "max-md:order-first" : ""}`}
                      dir="rtl"
                    >
                      {checklist
                        .map((section, sectionIndex) => ({ section, sectionIndex }))
                        .filter(({ section }) => section.side === side)
                        .map(({ section, sectionIndex }) => (
                          <ChecklistSectionRow
                            key={`${section.key ?? section.title}-${sectionIndex}`}
                            editable={isEditing}
                            section={section}
                            onToggle={(itemIndex) => toggleItem(sectionIndex, itemIndex)}
                          />
                        ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
