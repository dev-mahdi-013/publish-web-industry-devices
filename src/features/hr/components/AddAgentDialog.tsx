import { Button, Modal } from "@heroui/react";
import { useEffect, useState } from "react";
import { FormTextField } from "@/shared/components/FormTextField";
import { isValidPhone, sanitizePhoneInput } from "@/lib/phone";
import { usePhoneField } from "@/shared/hooks/usePhoneField";

type AddAgentDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAdd: (agent: { name: string; phone: string }) => void | Promise<unknown>;
};

const EMPTY_FORM = { name: "", phone: "" };

export function AddAgentDialog({ isOpen, onOpenChange, onAdd }: AddAgentDialogProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSubmitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({ name: false, phone: false });
  const [isClosing, setIsClosing] = useState(false);
  // The phone field shows the «XXXX XXX XXXX» groups while the form keeps the digits.
  const phoneField = usePhoneField(form.phone, (phone) => setForm((prev) => ({ ...prev, phone })));

  // Validation errors only appear after a field is blurred or after a failed submit.
  // They are also hidden while the modal is closing, so the exit animation never flashes them.
  const nameError =
    isOpen && !isClosing && touched.name && form.name.trim().length < 3
      ? "نام و نام خانوادگی را وارد کنید"
      : null;
  const phoneError =
    isOpen && !isClosing && touched.phone && !isValidPhone(form.phone)
      ? "شماره موبایل معتبر نیست"
      : null;

  const close = () => {
    setIsClosing(true);
    setForm(EMPTY_FORM);
    setTouched({ name: false, phone: false });
    onOpenChange(false);
  };

  useEffect(() => {
    if (isOpen) {
      setIsClosing(false);
      setForm(EMPTY_FORM);
      setTouched({ name: false, phone: false });
    }
  }, [isOpen]);

  const submit = async () => {
    if (form.name.trim().length < 3 || !isValidPhone(form.phone)) {
      setTouched({ name: true, phone: true });
      return;
    }
    try {
      setSubmitting(true);
      await onAdd({ name: form.name.trim(), phone: sanitizePhoneInput(form.phone) });
      close();
    } catch {
      // The mutation's onError already surfaces the backend message; keep the modal open.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => (open ? onOpenChange(true) : close())}
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="w-full max-w-[calc(100vw-2rem)] rounded-[28px] p-6 sm:max-w-[440px]">
          <Modal.CloseTrigger className="start-auto end-5 top-5" />
          <Modal.Header>
            <Modal.Heading className="text-lg font-bold">افزودن مامور</Modal.Heading>
          </Modal.Header>

          <div className="contents">
            <Modal.Body className="mt-3 flex flex-col gap-5 py-2">
              <FormTextField
                error={nameError}
                label="نام و نام خانوادگی"
                name="name"
                placeholder="نام و نام خانوادگی"
                value={form.name}
                onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                onChange={(value) => setForm((prev) => ({ ...prev, name: value }))}
              />

              <FormTextField
                autoComplete="off"
                error={phoneError}
                inputMode="numeric"
                label="شماره موبایل"
                ltr
                maxLength={13}
                name="phone"
                pattern="[0-9]*"
                placeholder="شماره موبایل"
                value={phoneField.value}
                onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                onChange={phoneField.onChange}
              />
            </Modal.Body>

            <Modal.Footer className="mt-3 justify-end gap-2">
              <Button className="px-5" isDisabled={isSubmitting} type="button" onPress={submit}>
                {isSubmitting ? "در حال ثبت..." : "تأیید"}
              </Button>
              <Button className="px-5" type="button" variant="secondary" onPress={close}>
                لغو
              </Button>
            </Modal.Footer>
          </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}