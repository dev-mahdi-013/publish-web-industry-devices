import { Button, Modal, Popover } from "@heroui/react";
import { CloseIcon } from "@solar-icons/react/linear/close";
import { PenIcon } from "@solar-icons/react/linear/pen";
import { useRef, useState } from "react";
import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import { cn } from "@/lib/cn";
import { OpaqueBackdrop } from "@/shared/components/OpaqueBackdrop";
import type { CompanyUnit, CompanyUnitRow } from "../data";
import { unitDialogLabels, unitEditLabels, unitStatusLabels } from "../constants";

function FieldRow({ label, value, onEdit }: { label: string; value: string; onEdit?: () => void }) {
  return (
    <div className="flex h-9 items-center justify-between gap-3 rounded-full bg-(--dash-track) px-5" dir="rtl">
      <span className="text-xs whitespace-nowrap text-(--dash-muted)">{label}</span>
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate text-end text-[13px] font-medium text-(--dash-ink)">{value}</span>
        {onEdit && (
          <button
            aria-label={`${unitEditLabels.landTitle} ${label}`}
            className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-(--dash-action) text-white transition-opacity hover:opacity-90"
            type="button"
            onClick={onEdit}
          >
            <PenIcon className="size-3" />
          </button>
        )}
      </span>
    </div>
  );
}

type LandCardProps = {
  unit: CompanyUnit;
  onRemove?: (unit: CompanyUnit) => void | Promise<unknown>;
  onEdit?: (unit: CompanyUnit) => void;
};

/** One land card of the dialog: status pill, date and title in the header, then its field rows. */
function LandCard({ unit, onRemove, onEdit }: LandCardProps) {
  const isInactive = unit.status === unitStatusLabels.inactive;
  const [isConfirmOpen, setConfirmOpen] = useState(false);
  const [isRemoving, setRemoving] = useState(false);
  const removeTriggerRef = useRef<HTMLButtonElement>(null);

  const confirmRemove = async () => {
    if (!onRemove) return;
    setRemoving(true);
    try {
      await onRemove(unit);
      setConfirmOpen(false);
    } catch {
      // The mutation error already surfaces the backend message; keep the popover open.
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div
      className={cn(
        "relative flex flex-col gap-2 rounded-[16px] bg-(--dash-surface) p-6 pb-8",
        isInactive && "opacity-60",
      )}
      dir="rtl"
    >
      {onRemove && !isInactive && (
        <>
          <OpaqueBackdrop isOpen={isConfirmOpen} />
          <Popover isOpen={isConfirmOpen} onOpenChange={setConfirmOpen}>
            <button
              ref={removeTriggerRef}
              aria-expanded={isConfirmOpen}
              aria-label={`${unitDialogLabels.removeLand} ${unit.title}`}
              className="absolute -top-2 -start-2 z-10 flex size-7 cursor-pointer items-center justify-center rounded-full bg-(--dash-danger) text-white transition-opacity hover:opacity-90"
              type="button"
              onClick={() => setConfirmOpen(!isConfirmOpen)}
            >
              <CloseIcon className="size-3" />
            </button>
            <Popover.Content
              className="w-[256px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl! bg-white shadow-(--box-shadow)"
              offset={8}
              placement="bottom end"
              shouldFlip
              triggerRef={removeTriggerRef}
            >
              <Popover.Dialog className="relative py-4 ps-4 pe-2 outline-none" dir="rtl">
                <p className="text-sm">آیا حذف {unit.title} را تأیید می‌کنید؟</p>
                <div className="flex justify-end gap-2 pt-6">
                  <Button
                    className="rounded-full px-4"
                    isDisabled={isRemoving}
                    isPending={isRemoving}
                    size="sm"
                    variant="danger"
                    onPress={confirmRemove}
                  >
                    حذف
                  </Button>
                  <Button
                    className="rounded-full px-4"
                    isDisabled={isRemoving}
                    size="sm"
                    variant="secondary"
                    onPress={() => setConfirmOpen(false)}
                  >
                    لغو
                  </Button>
                </div>
              </Popover.Dialog>
            </Popover.Content>
          </Popover>
        </>
      )}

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
          <FieldRow
            key={field.label}
            label={field.label}
            value={field.value}
            onEdit={!isInactive && field.editable && onEdit ? () => onEdit(unit) : undefined}
          />
        ))}
      </div>
    </div>
  );
}

type CompanyUnitDetailDialogProps = {
  row: CompanyUnitRow | null;
  onOpenChange: (isOpen: boolean) => void;
  /** Opens the form that links a new land to the company. */
  onAddLand?: (row: CompanyUnitRow) => void;
  /** Opens the form that edits one land of the company. */
  onEditLand?: (unit: CompanyUnit) => void;
  /** Asks to remove one land of the company from it. */
  onRemoveLand?: (unit: CompanyUnit) => void;
};

/** «مدیریت زمین»: the lands of one company side by side, with the add-land action in the header. */
export function CompanyUnitDetailDialog({
  row,
  onOpenChange,
  onAddLand,
  onEditLand,
  onRemoveLand,
}: CompanyUnitDetailDialogProps) {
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
            <div className="flex items-center justify-between gap-3 pe-6 pt-1 min-[640px]:pe-8">
              <span className="flex items-center gap-2 text-sm leading-none font-medium text-(--dash-eyebrow)">
                <span className="size-2 self-center rounded-full bg-(--dash-eyebrow)" />
                {unitDialogLabels.eyebrow}
              </span>

              <Button
                className="h-9 gap-1.5 rounded-full px-6 sm:w-[148px]"
                isDisabled={!row || !onAddLand}
                size="sm"
                variant="primary"
                onPress={() => row && onAddLand?.(row)}
              >
                <span className="text-[13px]">{unitDialogLabels.addLand}</span>
              </Button>
            </div>

            {row && (
              <div className="grid grid-cols-1 gap-6 px-3 pt-3 md:grid-cols-2 md:gap-x-6 md:pt-6">
                {row.units.map((unit) => (
                  <LandCard
                    key={unit.id}
                    unit={unit}
                    onEdit={onEditLand}
                    onRemove={onRemoveLand}
                  />
                ))}
              </div>
            )}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
