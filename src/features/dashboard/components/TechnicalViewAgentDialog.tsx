import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { Button, Checkbox, Modal } from "@heroui/react";
import { useEffect, useState } from "react";
import { FormTextField } from "@/shared/components/FormTextField";
import type { TechnicalAgentRecord } from "../api/technical-agents.api";

const DEPARTMENTS = [
  { id: 18, label: "اخطارهای فاضلاب" },
  { id: 17, label: "زباله و نخاله" },
  { id: 16, label: "آب و فاضلاب" },
];

type TechnicalViewAgentDialogProps = {
  agent: TechnicalAgentRecord | null;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (agent: { userId: string; accessDepartments: number[] }) => void | Promise<unknown>;
  onRemove: (agent: TechnicalAgentRecord) => void | Promise<unknown>;
};

export function TechnicalViewAgentDialog({
  agent,
  onOpenChange,
  onSave,
  onRemove,
}: TechnicalViewAgentDialogProps) {
  const [departments, setDepartments] = useState<number[]>([]);
  const [isSaving, setSaving] = useState(false);
  const [isRemoving, setRemoving] = useState(false);
  const [isConfirmingRemove, setConfirmingRemove] = useState(false);

  useEffect(() => {
    setDepartments(agent?.accessDepartments ?? []);
    setConfirmingRemove(false);
  }, [agent]);

  const close = () => onOpenChange(false);

  const toggleDepartment = (id: number, selected: boolean) => {
    setDepartments((prev) =>
      selected ? [...prev, id] : prev.filter((item) => item !== id),
    );
  };

  const save = async () => {
    if (!agent) return;
    try {
      setSaving(true);
      await onSave({ userId: agent.userId, accessDepartments: departments });
      close();
    } catch {
      // The mutation's onError already surfaces the backend message; keep the modal open.
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!agent) return;
    try {
      setRemoving(true);
      await onRemove(agent);
      setConfirmingRemove(false);
      close();
    } catch {
      // The mutation's onError already surfaces the backend message; keep the modal open.
    } finally {
      setRemoving(false);
    }
  };

  const isBusy = isSaving || isRemoving;

  return (
    <>
    <Modal.Backdrop
      isOpen={agent !== null}
      variant="blur"
      onOpenChange={(open) => (open ? undefined : close())}
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="w-full max-w-[calc(100vw-2rem)] rounded-[28px] p-6 sm:max-w-[440px]">
          <Modal.CloseTrigger className="start-auto end-5 top-5" />
          <Modal.Header>
            <Modal.Heading className="text-lg font-bold">مشاهده مامور</Modal.Heading>
          </Modal.Header>

          <div className="contents">
            <Modal.Body className="mt-3 flex flex-col gap-5 py-2">
              <FormTextField
                readOnly
                label="نام و نام خانوادگی"
                name="name"
                value={agent?.name ?? ""}
                onChange={() => undefined}
              />

              <FormTextField
                readOnly
                label="شماره همراه"
                ltr
                name="phone"
                value={agent?.phone ?? ""}
                onChange={() => undefined}
              />

              <div className="mt-4 flex flex-col gap-4">
                <span className="text-sm font-bold text-foreground">دسترسی ها</span>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 pb-2">
                    <span className="text-xs text-(--dash-muted)">بخش ها</span>
                    <span aria-hidden className="h-px flex-1 bg-(--dash-checkbox-idle)" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {DEPARTMENTS.map((department) => (
                      <Checkbox
                        key={department.id}
                        aria-label={department.label}
                        className="group"
                        isDisabled={isBusy || !agent?.isActive}
                        isSelected={departments.includes(department.id)}
                        onChange={(selected) => toggleDepartment(department.id, selected)}
                      >
                        <Checkbox.Content>
                          <Checkbox.Control className="size-4 rounded-[4px] bg-(--dash-checkbox-idle)">
                            <Checkbox.Indicator />
                          </Checkbox.Control>
                          <span className="text-sm text-(--dash-ink)">{department.label}</span>
                        </Checkbox.Content>
                      </Checkbox>
                    ))}
                  </div>
                </div>
              </div>
            </Modal.Body>

            <Modal.Footer className="mt-10 flex items-center justify-between gap-2">
              <Button
                className="gap-1.5 rounded-full px-5"
                isDisabled={isBusy || !agent?.isActive}
                type="button"
                variant="danger"
                onPress={() => setConfirmingRemove(true)}
              >
                <TrashBinTrashIcon className="size-5" />
                عزل
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  className="px-5"
                  isDisabled={isBusy || !agent?.isActive}
                  type="button"
                  onPress={save}
                >
                  {isSaving ? "در حال ذخیره..." : "تأیید"}
                </Button>
                <Button className="px-5" type="button" variant="secondary" onPress={close}>
                  لغو
                </Button>
              </div>
            </Modal.Footer>
          </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>

    <Modal.Backdrop
      isOpen={isConfirmingRemove}
      variant="blur"
      onOpenChange={(open) => {
        if (!open && !isRemoving) setConfirmingRemove(false);
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="تایید عزل"
          className="max-w-[420px] rounded-[24px] bg-white p-5"
          dir="rtl"
        >
          <Modal.Body className="flex flex-col gap-4 p-0">
            <p className="text-base font-medium text-(--dash-ink)">
              آیا از عزل این مامور مطمئن هستید؟
            </p>
            <div className="flex items-center justify-end gap-3">
              <Button
                className="rounded-full px-6"
                isDisabled={isRemoving}
                variant="secondary"
                onPress={() => setConfirmingRemove(false)}
              >
                خیر
              </Button>
              <Button
                className="rounded-full px-6"
                isDisabled={isRemoving}
                variant="danger"
                onPress={remove}
              >
                {isRemoving ? "در حال عزل..." : "بله"}
              </Button>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
    </>
  );
}
