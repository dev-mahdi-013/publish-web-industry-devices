import type { ReactNode } from "react";
import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import { ConfirmModal } from "@/shared/components/ConfirmModal";
import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import type { ExitBillRow } from "../data";
import { useExitBillInfo } from "../hooks/useExitBills";
import { PlateBadge } from "./PlateBadge";

function SectionTitle({ children }: { children: string }) {
  return (
    <span className="flex items-center gap-2 text-sm leading-none text-(--dash-muted)">
      <span className="size-1 rounded-full bg-(--dash-muted-faint)" />
      {children}
    </span>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-[35px] items-center justify-between gap-3 rounded-[18px] bg-(--dash-track-soft) px-[18px]">
      <span className="text-xs text-(--dash-muted)">{label}</span>
      <div className="flex truncate text-sm font-medium text-(--dash-ink)">{children}</div>
    </div>
  );
}

function TextValue({ value }: { value: string }) {
  return <span dir={/^[+\d][\d+\s-]*$/.test(value) ? "ltr" : undefined}>{value}</span>;
}

function DateChip({ icon, value }: { icon: string; value: string }) {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-[22px] bg-(--dash-date-chip) px-2 text-xs whitespace-nowrap text-(--dash-text)">
      <img alt="" aria-hidden className="size-3" src={icon} />
      <span className="pt-[4px] tabular-nums leading-none" dir="ltr">
        {value}
      </span>
    </span>
  );
}

function DateValue({ date, time }: { date: string; time: string }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap">
      <DateChip icon={clockIconUrl} value={time} />
      <DateChip icon={calendarIconUrl} value={date} />
    </span>
  );
}

/** «جزئیات قبض خروج»: the full record of one exit bill. */
export function ExitBillDetailDialog({
  row: listRow,
  onOpenChange,
  guard = false,
  actionLabel,
  actionTone = "accept",
  isActionPending = false,
  onAction,
}: {
  row: ExitBillRow | null;
  onOpenChange: (isOpen: boolean) => void;
  guard?: boolean;
  actionLabel?: string;
  actionTone?: "accept" | "undo";
  isActionPending?: boolean;
  onAction?: () => void;
}) {
  const [isConfirmOpen, setConfirmOpen] = useState(false);
  // The list row shows at once; the bill's own record fills in whatever the list did not carry.
  const row = useExitBillInfo(listRow, guard);

  return (
    <>
    <Modal.Backdrop
      isOpen={row !== null}
      variant="blur"
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setConfirmOpen(false);
          onOpenChange(false);
        }
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="جزئیات قبض خروج"
          className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[900px] overflow-y-auto rounded-[26px] bg-(--dash-track) py-5 px-8 min-[640px]:py-7 min-[640px]:px-14 lg:py-8 lg:px-20"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-4 top-4 min-[640px]:end-6 min-[640px]:top-6" />

          <Modal.Body className="flex flex-col gap-6 p-0">
            {onAction && actionLabel ? (
              <Button
                className="mt-6 w-full"
                style={{ height: 36, minHeight: 36 }}
                isDisabled={isActionPending}
                variant={actionTone === "undo" ? "danger" : "primary"}
                onPress={() => setConfirmOpen(true)}
              >
                {isActionPending ? "در حال انجام..." : actionLabel}
              </Button>
            ) : null}

            <span className="flex items-center gap-2 pt-1 text-sm leading-none font-medium text-(--dash-eyebrow)">
              <span className="size-1.5 rounded-full bg-(--dash-eyebrow)" />
              جزئیات قبض خروج
            </span>

            {row && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-x-8">
                <div className="flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-4">
                    <SectionTitle>اطلاعات صدور</SectionTitle>
                    <div className="flex flex-col items-start gap-0.5">
                      <span className="text-micro text-(--dash-muted)">شماره قبض</span>
                      <span
                        className="text-[22px] leading-8 font-medium tracking-wide text-(--dash-ink)"
                        dir="ltr"
                      >
                        {row.subscription}
                      </span>
                    </div>
                  </div>
                  <DetailRow label="تاریخ صدور">
                    <DateValue date={row.date} time={row.time} />
                  </DetailRow>
                  <DetailRow label="تاریخ خروج">
                    <DateValue date={row.date} time={row.time} />
                  </DetailRow>

                  <DetailRow label="تایید شده توسط">
                    <TextValue value={row.approvedBy} />
                  </DetailRow>

                  <SectionTitle>اطلاعات خودرو</SectionTitle>
                  <DetailRow label="پلاک خودرو">
                    <PlateBadge plate={row.plate} />
                  </DetailRow>
                  <DetailRow label="نوع خودرو">
                    <TextValue value={row.vehicleType} />
                  </DetailRow>
                </div>

                <div className="flex flex-col gap-5">
                  <SectionTitle>اطلاعات راننده</SectionTitle>
                  <DetailRow label="نام">
                    <TextValue value={row.driverName} />
                  </DetailRow>
                  <DetailRow label="شماره تماس">
                    <span dir="ltr">{row.driverPhone}</span>
                  </DetailRow>

                  <SectionTitle>اطلاعات صادر کننده</SectionTitle>
                  <DetailRow label="نام">
                    <TextValue value={row.issuer} />
                  </DetailRow>

                  <SectionTitle>اطلاعات بار</SectionTitle>
                  <DetailRow label="نوع">
                    <TextValue value={row.loadType} />
                  </DetailRow>
                  <DetailRow label="توضیحات">
                    <TextValue value={row.loadDescription} />
                  </DetailRow>
                </div>
              </div>
            )}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>

      {onAction && actionLabel ? (
        <ConfirmModal
          confirmLabel="تایید"
          confirmVariant={actionTone === "undo" ? "danger" : "primary"}
          isOpen={isConfirmOpen}
          isPending={isActionPending}
          message={
            actionTone === "undo"
              ? "آیا از لغو تایید این قبض خروج مطمئن هستید؟"
              : "آیا از تایید این قبض خروج مطمئن هستید؟"
          }
          onConfirm={() => {
            setConfirmOpen(false);
            onAction();
          }}
          onOpenChange={setConfirmOpen}
        />
      ) : null}
    </>
  );
}
