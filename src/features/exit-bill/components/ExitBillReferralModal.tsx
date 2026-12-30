import { Button, Modal, Spinner } from "@heroui/react";
import backBtnUrl from "@/assets/images/icons/back-btn.svg";
import closeUrl from "@/assets/images/icons/close.svg";

type ExitBillReferralModalProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  isPending?: boolean;
  actionLabel: string;
  actionTone?: "accept" | "undo";
  message: string;
  onConfirm: () => void;
};

/** Modal styled like the office-automation «ارجاع» dialog, used to confirm exit-bill approval. */
export function ExitBillReferralModal({
  isOpen,
  onOpenChange,
  isPending = false,
  actionLabel,
  message,
  onConfirm,
}: ExitBillReferralModalProps) {
  const handleClose = () => {
    if (isPending) return;
    onOpenChange(false);
  };

  return (
    <Modal.Backdrop
      isDismissable={!isPending}
      isKeyboardDismissDisabled={isPending}
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => (open ? onOpenChange(true) : handleClose())}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label={actionLabel}
          className="relative w-[491px] h-[320px] max-w-[calc(100vw-2rem)] rounded-[28px] bg-white px-10 py-7 shadow-2xl flex flex-col justify-between"
          dir="rtl"
        >
          <Modal.Body className="flex min-h-0 flex-1 flex-col gap-6 p-0 text-start select-none">
            <div className="flex h-11 items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  aria-label="بستن"
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#EBEBEC] text-[#52525B] hover:bg-[#E0E0E2] transition-colors"
                  type="button"
                  onClick={handleClose}
                >
                  <img alt="" aria-hidden className="size-2.5" src={closeUrl} />
                </button>
                <span className="text-base font-medium leading-none text-[#27272A]">
                  {actionLabel}
                </span>
              </div>

              <button
                className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#EBEBEC] px-5 text-sm font-medium text-(--dash-icon-strong) hover:bg-[#E0E0E2] transition-colors"
                type="button"
                onClick={handleClose}
              >
                <img alt="" aria-hidden className="size-4" src={backBtnUrl} />
                بازگشت به صفحه قبل
              </button>
            </div>

            <div className="flex flex-1 items-center justify-center">
              <p className="text-sm text-[#27272A] text-center">{message}</p>
            </div>
          </Modal.Body>

          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              className="h-9 min-w-[145px] rounded-full bg-[#0085FF] px-6 text-sm font-normal text-white hover:bg-blue-600 transition-colors shadow-none"
              isDisabled={isPending}
              isPending={isPending}
              onPress={() => {
                onConfirm();
              }}
            >
              {isPending ? <Spinner size="sm" /> : actionLabel}
            </Button>

            <Button
              className="h-9 min-w-[58px] rounded-full bg-[#F4F5F7] px-4 text-sm font-normal text-[#1D63AE] hover:bg-[#E4E4E7] transition-colors shadow-none"
              isDisabled={isPending}
              onPress={handleClose}
            >
              لغو
            </Button>
          </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}