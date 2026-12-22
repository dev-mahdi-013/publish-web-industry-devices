import { Button, Modal, TextArea } from "@heroui/react";
import { useEffect, useState } from "react";
import type { TechnicalWarnRow } from "../api/technical-warns.api";
import {
  useDeleteTechnicalWarn,
  useUpdateTechnicalWarn,
} from "../hooks/useTechnicalWarns";
import { SummaryField } from "./TechnicalWaterSewageDialogParts";

function FieldLabel({ children }: { children: string }) {
  return (
    <h3 className="flex items-center gap-1 text-sm font-medium text-(--dash-ink)">
      <span className="size-[7px] rounded-full bg-(--dash-section-dot)" />
      {children}
    </h3>
  );
}

export function TechnicalWarnEditDialog({
  editing,
  onOpenChange,
}: {
  editing: TechnicalWarnRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isOpen = editing !== null;
  const [description, setDescription] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const updateWarn = useUpdateTechnicalWarn();
  const deleteWarn = useDeleteTechnicalWarn();

  useEffect(() => {
    if (!isOpen) return;
    setDescription(editing?.description ?? "");
    setConfirmDelete(false);
  }, [isOpen, editing]);

  const isPending = updateWarn.isPending || deleteWarn.isPending;
  const canSubmit = description.trim() !== "" && !isPending;

  const close = () => {
    setConfirmDelete(false);
    onOpenChange(false);
  };

  const submit = () => {
    if (!canSubmit || !editing) return;
    updateWarn.mutate(
      {
        itemId: editing.id,
        payload: {
          landId: editing.landId,
          description: description.trim(),
        },
      },
      { onSuccess: close },
    );
  };

  const remove = () => {
    if (!editing) return;
    deleteWarn.mutate(editing.id, { onSuccess: close });
  };

  return (
    <>
      <Modal.Backdrop
        isOpen={isOpen}
        variant="blur"
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="ویرایش اخطار"
            className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[466px] overflow-y-auto rounded-[24px] bg-white p-4 min-[640px]:w-[calc(100vw-2rem)] min-[640px]:rounded-[28px] min-[640px]:p-6"
            dir="rtl"
          >
            <Modal.CloseTrigger className="start-auto end-5 top-5" />
            <Modal.Header>
              <Modal.Heading className="text-[20px] font-bold text-(--dash-ink)">
                ویرایش اخطار
              </Modal.Heading>
            </Modal.Header>

            <Modal.Body className="mt-7 flex flex-col gap-5 p-0 ps-[2px] pe-[2px]">
              <section className="flex flex-col gap-3">
                <FieldLabel>واحد صنعتی</FieldLabel>
                <div className="grid grid-cols-2 overflow-hidden rounded-[14px] bg-(--dash-track) [&>*]:relative [&>*+*]:before:absolute [&>*+*]:before:start-0 [&>*+*]:before:top-1/2 [&>*+*]:before:h-1/2 [&>*+*]:before:w-px [&>*+*]:before:-translate-y-1/2 [&>*+*]:before:bg-white">
                  <SummaryField label="نام واحد صنعتی" value={editing?.company ?? "——"} />
                  <SummaryField label="کد تفصیلی" value={editing?.code ?? "——"} />
                </div>
              </section>

            <div className="flex flex-col gap-1.5">
              <FieldLabel>توضیحات</FieldLabel>
              <TextArea
                aria-label="توضیحات"
                dir="rtl"
                className="text-right mb-2 mt-2 h-[120px] min-h-[120px] w-full resize-y rounded-[12px] bg-[rgba(249,249,249,0.92)] px-3 py-2 text-sm text-(--dash-ink) outline-none shadow-[0px_2px_4px_rgba(0,0,0,0.04),0px_1px_2px_rgba(0,0,0,0.06),0px_0px_1px_rgba(0,0,0,0.06)] focus-visible:ring-2 focus-visible:ring-(--dash-action)"
                placeholder="متن اخطار را وارد کنید"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
            </Modal.Body>

            <Modal.Footer className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <Button
                className="w-full rounded-full bg-(--dash-danger) px-5 text-white min-[640px]:w-auto"
                isDisabled={isPending}
                type="button"
                onPress={() => setConfirmDelete(true)}
              >
                حذف
              </Button>
              <div className="flex w-full items-center gap-2 min-[640px]:w-auto">
                <Button
                  className="flex-1 px-6 min-[640px]:flex-none"
                  isDisabled={!canSubmit}
                  type="button"
                  onPress={submit}
                >
                  {updateWarn.isPending ? "در حال ثبت..." : "تأیید"}
                </Button>
                <Button
                  className="flex-1 px-6 min-[640px]:flex-none"
                  type="button"
                  variant="secondary"
                  onPress={close}
                >
                  لغو
                </Button>
              </div>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <Modal.Backdrop
        isOpen={confirmDelete}
        variant="blur"
        onOpenChange={(open) => {
          if (!open && !deleteWarn.isPending) setConfirmDelete(false);
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="تأیید حذف"
            className="max-w-[420px] rounded-[24px] bg-white p-5"
            dir="rtl"
          >
            <Modal.CloseTrigger className="start-auto end-5 top-5" />
            <Modal.Body className="flex flex-col gap-4 p-0">
              <p className="text-base font-medium text-(--dash-ink)">
                آیا از حذف این اخطار مطمئن هستید؟
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  className="rounded-full px-6"
                  isDisabled={deleteWarn.isPending}
                  variant="secondary"
                  onPress={() => setConfirmDelete(false)}
                >
                  انصراف
                </Button>
                <Button
                  className="rounded-full bg-(--dash-danger) px-6 text-white"
                  isDisabled={deleteWarn.isPending}
                  onPress={remove}
                >
                  {deleteWarn.isPending ? "در حال حذف..." : "حذف"}
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
