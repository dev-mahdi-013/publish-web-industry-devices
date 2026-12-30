import { Button, Modal } from "@heroui/react";

type ConfirmModalProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: "danger" | "primary" | "secondary";
  isPending?: boolean;
  isDisabled?: boolean;
  onConfirm: () => void;
};

export function ConfirmModal({
  isOpen,
  onOpenChange,
  message,
  confirmLabel,
  cancelLabel = "لغو",
  confirmVariant = "primary",
  isPending = false,
  isDisabled = false,
  onConfirm,
}: ConfirmModalProps) {
  const handleOpenChange = (open: boolean) => {
    if (!open && isPending) return;
    onOpenChange(open);
  };

  return (
    <Modal.Backdrop
      isDismissable={!isPending}
      isKeyboardDismissDisabled={isPending}
      isOpen={isOpen}
      variant="blur"
      onOpenChange={handleOpenChange}
    >
      <Modal.Container placement="center">
        <Modal.Dialog aria-label={message} className="max-w-[420px] rounded-[24px] bg-white p-5" dir="rtl">
          <Modal.Body className="flex flex-col gap-4 p-0">
            <p className="text-base font-medium text-(--dash-ink)">{message}</p>
            <div className="flex items-center justify-end gap-3">
              <Button
                className="rounded-full px-6"
                isDisabled={isPending}
                variant="secondary"
                onPress={() => handleOpenChange(false)}
              >
                {cancelLabel}
              </Button>
              <Button
                className={
                  confirmVariant === "primary"
                    ? "rounded-full bg-(--dash-action) px-6 text-white"
                    : "rounded-full px-6"
                }
                isDisabled={isDisabled}
                isPending={isPending}
                variant={confirmVariant}
                onPress={onConfirm}
              >
                {confirmLabel}
              </Button>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
