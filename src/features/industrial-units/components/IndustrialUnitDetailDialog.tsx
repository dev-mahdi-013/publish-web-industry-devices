import { Modal } from "@heroui/react";
import { CloseIcon } from "@solar-icons/react/linear/close";
import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import { cn } from "@/lib/cn";
import type { IndustrialUnit, IndustrialUnitRow } from "../data";
import { unitDialogLabels, unitStatusLabels } from "../constants";

function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-[18px] bg-(--dash-track) px-5 py-2" dir="rtl">
      <span className="text-xs whitespace-nowrap text-(--dash-muted)">{label}</span>
      <span className="text-end text-[13px] leading-5 font-medium text-(--dash-ink)">{value}</span>
    </div>
  );
}

/** One card of the dialog: the unit header (status pill, date, title) and its field rows. */
function UnitCard({ unit }: { unit: IndustrialUnit }) {
  const isInactive = unit.status === unitStatusLabels.inactive;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-[16px] bg-(--dash-surface) p-6 pb-8",
        isInactive && "opacity-60",
      )}
      dir="rtl"
    >
      <div className="flex items-center gap-2 px-1 pb-2">
        <span className="me-auto text-[13px] font-medium text-(--dash-ink)">{unit.title}</span>
        <span className="inline-flex h-6 items-center gap-1 rounded-[22px] bg-(--dash-meta-chip) px-2 text-xs whitespace-nowrap text-(--dash-text)">
          <img alt="" aria-hidden className="size-2.5" src={calendarIconUrl} />
          <span className="pt-[4px] tabular-nums leading-none" dir="ltr">
            {unit.date}
          </span>
        </span>
        <span
          className={cn(
            "inline-flex h-6 items-center rounded-full border px-2 text-xs",
            isInactive
              ? "border-(--dash-status-border) bg-(--dash-status-fill) text-(--dash-muted)"
              : "border-(--dash-success-border) bg-(--dash-success-tint) text-(--dash-success)",
          )}
        >
          {unit.status}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {unit.fields.map((field) => (
          <FieldRow key={field.label} label={field.label} value={field.value} />
        ))}
      </div>
    </div>
  );
}

/** Industrial unit details: the units of one company, side by side like the design. */
export function IndustrialUnitDetailDialog({
  row,
  onOpenChange,
}: {
  row: IndustrialUnitRow | null;
  onOpenChange: (isOpen: boolean) => void;
}) {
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
          aria-label={unitDialogLabels.ariaLabel}
          className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[930px] overflow-y-auto rounded-[26px] bg-(--dash-track) p-5 min-[640px]:p-7 lg:p-8"
          dir="rtl"
        >
          <Modal.CloseTrigger
            aria-label={unitDialogLabels.close}
            className="start-auto end-4 top-4 flex size-6 min-h-0 min-w-0 items-center justify-center rounded-full bg-(--icon-button) p-0 text-(--dash-close-icon) hover:bg-(--icon-button-hover) min-[640px]:end-6 min-[640px]:top-6"
          >
            <CloseIcon className="size-3.5" />
          </Modal.CloseTrigger>

          <Modal.Body className="flex flex-col gap-6 p-0 text-start" dir="rtl">
            <span className="flex items-center gap-2 pt-1 text-sm leading-none font-medium text-(--dash-eyebrow)">
              <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
              {unitDialogLabels.eyebrow}
            </span>

            {row && (
              <div className="grid grid-cols-1 gap-6 pt-1 md:grid-cols-2 md:gap-x-6 md:pt-4">
                {row.units.map((unit) => (
                  <UnitCard key={unit.id} unit={unit} />
                ))}
              </div>
            )}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
