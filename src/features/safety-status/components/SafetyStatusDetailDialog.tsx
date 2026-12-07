import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Modal, TextArea } from "@heroui/react";
import { CloseIcon } from "@solar-icons/react/linear/close";
import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import checkIconUrl from "@/assets/images/icons/check-2.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import disabledCheckIconUrl from "@/assets/images/icons/disabled-check.svg";
import {
  buildSafetyForm,
  getSafetyLevel,
  type SafetyChecklistSection,
  type SafetyRow,
} from "../data";
import { buildSafetyChecklist } from "../api/safety.api";
import { getErrorMessage } from "@/lib/http";
import { useSafetyDetail, useSubmitSafetyState } from "../hooks/useSafetyStatus";
import { fromEpoch } from "@/lib/industry-http";
import { formatJalali } from "@/lib/date";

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

/** Always-editable «یادداشت مدیر». */
function NoteField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-col gap-2 max-md:order-first" dir="rtl">
      <span className="text-xs font-medium text-(--dash-muted)">یادداشت مدیر</span>
      <TextArea
        aria-label="یادداشت مدیر"
        className="min-h-[92px] resize-none rounded-[11px] bg-white px-[12px] py-2.5 text-right text-sm font-medium text-(--dash-ink) shadow-none!"
        dir="rtl"
        fullWidth
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

/** «وضعیت ایمنی»: label, level text with the percentage, and the bar (no card, like the design). */
function ScoreBlock({ score }: { score: number | null }) {
  const level = getSafetyLevel(score);

  return (
    <div className="flex flex-col gap-1.5" dir="rtl">
      <span className="text-xs font-medium text-(--dash-safety-label)">وضعیت ایمنی</span>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm leading-5 font-medium text-(--dash-ink)">{level.label}</span>
        <span className="text-base leading-5 font-medium text-(--dash-safety-percent)" dir="ltr">
          {score === null ? "-" : `${score}%`}
        </span>
      </div>
      <span className="relative h-5 w-full overflow-hidden rounded-full bg-(--dash-safety-track)" dir="ltr">
        {score !== null && (
          <span
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ width: `${score}%`, backgroundColor: level.color }}
          />
        )}
      </span>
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

function ChecklistSection({
  section,
  onToggle,
}: {
  section: SafetyChecklistSection;
  onToggle: (itemIndex: number) => void;
}) {
  const isEnabled = section.isEnabled !== false;

  return (
    <div className="flex flex-col gap-1.5" dir="rtl">
      <SectionTitle>{section.title}</SectionTitle>
      {section.items.map((item, index) => (
        <button
          key={item.question}
          aria-checked={isEnabled && item.isPassed}
          aria-disabled={!isEnabled}
          className={`flex min-h-[35px] w-full items-start justify-start gap-2.5 rounded-[22px] pt-2 pb-1.5 ps-3 pe-8 text-right outline-none focus:outline-none focus-visible:outline-none ${
            isEnabled
              ? item.isPassed
                ? "cursor-pointer bg-(--dash-success-checklist)"
                : "cursor-pointer bg-(--dash-danger-checklist)"
              : "cursor-default bg-[#E9E9E9]"
          }`}
          dir="rtl"
          disabled={!isEnabled}
          role="checkbox"
          type="button"
          onClick={() => {
            if (isEnabled) onToggle(index);
          }}
        >
          <span
            className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[6px] border text-white ${
              isEnabled
                ? item.isPassed
                  ? "cursor-pointer border-(--dash-checklist-pass) bg-(--dash-checklist-pass)"
                  : "cursor-pointer border-(--dash-checklist-fail) bg-(--dash-checklist-fail)"
                : "border-[#AEAEB2] bg-[#AEAEB2]"
            }`}
            onClick={(event) => {
              event.stopPropagation();
              if (isEnabled) onToggle(index);
            }}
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
        </button>
      ))}
    </div>
  );
}

/** «جزئیات وضعیت ایمنی»: the inspection record of one company. */
export function SafetyStatusDetailDialog({
  row,
  onOpenChange,
}: {
  row: SafetyRow | null;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const { detail, isLoading, isError, error } = useSafetyDetail(
    row?.companyId,
    row?.landId,
    row !== null,
  );
  const submitSafety = useSubmitSafetyState();
  const [noteOverride, setNoteOverride] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [checklistOverride, setChecklistOverride] = useState<
    SafetyChecklistSection[] | null
  >(null);

  const lastRowId = useRef<number | null>(null);

  // A different company starts from its own note and checks; reopening the same one keeps the edits.
  useEffect(() => {
    if (row === null || lastRowId.current === row.id) return;
    lastRowId.current = row.id;
    setNoteOverride(null);
    setChecklistOverride(null);
  }, [row]);

  // The detail may arrive after the dialog opens, so keep the textarea in sync until it is edited.
  useEffect(() => {
    setNoteDraft(noteOverride ?? detail?.description ?? row?.note ?? "");
  }, [row?.id, noteOverride, detail?.description, row?.note]);

  const effectiveRow: SafetyRow | null = row
    ? {
        ...row,
        company: detail?.companyName ?? row.company,
        companyCode: detail?.landCodeId ?? row.companyCode,
        inspector: detail?.reviewerName ?? row.inspector,
        inspectionDate: detail?.reviewedDate
          ? formatJalali(fromEpoch(detail.reviewedDate))
          : row.inspectionDate,
        inspectionTime: detail?.reviewedDate
          ? new Date(fromEpoch(detail.reviewedDate)!).toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : row.inspectionTime,
        score: detail?.safetyRate ?? row.score,
        note: detail?.description ?? row.note,
        checklist: detail?.safetyForm
          ? buildSafetyChecklist(detail.safetyForm)
          : row.checklist,
      }
    : null;

  const checklist = checklistOverride ?? effectiveRow?.checklist ?? [];

  const submit = () => {
    if (!row?.companyId || !row?.landId) return;
    submitSafety.mutate(
      {
        companyId: row.companyId,
        landId: row.landId,
        description: noteDraft.trim(),
        dangerRank: detail?.dangerRank ?? 1,
        safetyForm: buildSafetyForm(checklist),
      },
      {
        onSuccess: () => {
          setNoteOverride(noteDraft.trim());
          onOpenChange(false);
        },
      },
    );
  };

  const toggleChecklistItem = (sectionIndex: number, itemIndex: number) => {
    setChecklistOverride(
      checklist.map((section, index) =>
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

  return (
    <Modal.Backdrop
      isOpen={row !== null}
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
            <span className="flex shrink-0 items-center gap-2 pt-1 text-sm leading-none font-medium text-(--dash-eyebrow)">
              <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
              جزئیات وضعیت ایمنی
            </span>

            {isLoading && row ? (
              <div className="flex items-center justify-center py-10">
                <span className="text-sm text-(--dash-muted)">در حال دریافت جزئیات...</span>
              </div>
            ) : isError ? (
              // `readSafety` answers 404 «No safety data found…» for a company nobody reviewed yet.
              <p className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-(--dash-muted)">
                {getErrorMessage(error, "دریافت جزئیات وضعیت ایمنی انجام نشد")}
              </p>
            ) : effectiveRow ? (
              <>
                {/* Header, score, note and the checklist columns. From md the header group stays in
                    view and only the checklist below it scrolls. */}
                <div className="flex flex-col gap-6 px-4 pt-2 md:min-h-0 md:flex-1 md:px-12 md:pt-6">
                  {/* Header group: the company fields, the safety score and the inspector note. */}
                  <div className="flex shrink-0 flex-col gap-5 md:gap-6">
                    <div className="grid grid-cols-2 gap-5 md:grid-cols-4" dir="rtl">
                      <InfoField label="نام شرکت">
                        <span>{effectiveRow.company}</span>
                      </InfoField>
                      <InfoField label="کد تفصیلی">
                        <span dir="ltr">{effectiveRow.companyCode}</span>
                      </InfoField>
                      <InfoField label="نام مأمور">
                        <span>{effectiveRow.inspector}</span>
                      </InfoField>
                      <div className="flex flex-col gap-1">
                        <span className="flex w-full flex-col items-end gap-1 whitespace-nowrap">
                          <DateChip icon={calendarIconUrl} value={effectiveRow.inspectionDate} />
                          <DateChip icon={clockIconUrl} value={effectiveRow.inspectionTime} />
                        </span>
                      </div>
                    </div>

                    {/* LTR grid so the safety status sits on the left and the note on the right, as in the design. */}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-x-8" dir="ltr">
                      <ScoreBlock score={effectiveRow.score} />
                      <NoteField value={noteDraft} onChange={setNoteDraft} />
                    </div>
                  </div>

                  {/* The grid is LTR on purpose so each column keeps a fixed physical side whatever direction it inherits.
                      Every section says which side it belongs to (see `side` in data.ts); each column itself stays RTL. */}
                  <div
                    className="grid grid-cols-1 gap-6 md:min-h-0 md:flex-1 md:grid-cols-2 md:content-start md:gap-x-8 md:overflow-y-auto md:overscroll-contain md:pe-2"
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
                            <ChecklistSection
                              key={section.title}
                              section={section}
                              onToggle={(itemIndex) =>
                                toggleChecklistItem(sectionIndex, itemIndex)
                              }
                            />
                          ))}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
          </Modal.Body>

          <Modal.Footer className="mt-8 justify-end px-4 pb-1 md:px-12">
            <Button
              className="h-9 rounded-full px-6 text-sm"
              isDisabled={
                submitSafety.isPending ||
                !row?.companyId ||
                !row?.landId ||
                !detail?.safetyForm
              }
              type="button"
              onPress={submit}
            >
              {submitSafety.isPending ? "در حال ثبت..." : "ثبت"}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
