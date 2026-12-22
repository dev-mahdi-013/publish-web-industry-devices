import { Button, Modal } from "@heroui/react";
import { useEffect, useState } from "react";
import { formatAmount } from "@/features/contracts/data";
import { FormTextField } from "@/shared/components/FormTextField";
import { StatusChip } from "@/shared/components/StatusChip";
import type { TechnicalWasteRow } from "../api/technical-waste.api";
import {
  useDeleteTechnicalWaste,
  useUpdateTechnicalWaste,
} from "../hooks/useTechnicalWaste";
import { SummaryField } from "./TechnicalWaterSewageDialogParts";

function FieldLabel({ children }: { children: string }) {
  return (
    <h3 className="flex items-center gap-1 text-sm font-medium text-(--dash-ink)">
      <span className="size-[7px] rounded-full bg-(--dash-section-dot)" />
      {children}
    </h3>
  );
}

function kindOf(kind: string) {
  return kind === "Updated"
    ? { label: "ویرایش شده", tone: "warning" as const }
    : { label: "ثبت شده", tone: "accent" as const };
}

export function TechnicalWasteEditDialog({
  editing,
  onOpenChange,
}: {
  editing: TechnicalWasteRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isOpen = editing !== null;
  const [garbageCount, setGarbageCount] = useState("");
  const [wasteCount, setWasteCount] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const updateWaste = useUpdateTechnicalWaste();
  const deleteWaste = useDeleteTechnicalWaste();

  useEffect(() => {
    if (!isOpen) return;
    setGarbageCount(editing ? String(editing.garbageCount) : "");
    setWasteCount(editing ? String(editing.wasteCount) : "");
    setConfirmDelete(false);
  }, [isOpen, editing]);

  const isPending = updateWaste.isPending || deleteWaste.isPending;
  const hasCount = Number(garbageCount || 0) > 0 || Number(wasteCount || 0) > 0;
  const canSubmit = hasCount && !isPending;

  const close = () => {
    setConfirmDelete(false);
    onOpenChange(false);
  };

  const submit = () => {
    if (!canSubmit || !editing) return;
    updateWaste.mutate(
      {
        itemId: editing.id,
        payload: {
          landId: editing.landId,
          garbageCount: Number(garbageCount || 0),
          wasteCount: Number(wasteCount || 0),
        },
      },
      { onSuccess: close },
    );
  };

  const remove = () => {
    if (!editing) return;
    deleteWaste.mutate(editing.id, { onSuccess: close });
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
            aria-label="مشاهده زباله و نخاله"
            className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[610px] overflow-y-auto rounded-[24px] bg-white p-4 min-[640px]:w-[calc(100vw-2rem)] min-[640px]:rounded-[28px] min-[640px]:p-6"
            dir="rtl"
          >
            <Modal.CloseTrigger className="start-auto end-5 top-5" />
            <Modal.Header>
              <Modal.Heading className="text-[20px] font-bold text-(--dash-ink)">
                مشاهده زباله و نخاله
              </Modal.Heading>
            </Modal.Header>

            <Modal.Body className="mt-7 flex flex-col gap-5 p-0 ps-[2px] pe-[2px]">
              <section className="flex flex-col gap-3">
                <FieldLabel>واحد صنعتی</FieldLabel>
                <div className="grid grid-cols-2 overflow-hidden rounded-[14px] bg-(--dash-track) [&>*]:relative [&>*+*]:before:absolute [&>*+*]:before:start-0 [&>*+*]:before:top-1/2 [&>*+*]:before:h-1/2 [&>*+*]:before:w-px [&>*+*]:before:-translate-y-1/2 [&>*+*]:before:bg-white">
                  <SummaryField label="نام واحد صنعتی" value={editing?.company ?? "——"} />
                  <SummaryField label="کد اقتصادی" value={editing?.code ?? "——"} />
                </div>
              </section>

              {editing && editing.history.length > 0 && (
                <div className="overflow-x-auto rounded-[14px] border border-(--dash-border) bg-white">
                  <table className="w-full min-w-[380px] border-collapse text-sm text-(--dash-ink)">
                    <thead className="border-b border-(--dash-border) bg-(--dash-table-head)">
                      <tr>
                        <th className="px-2 py-2.5 text-start text-xs font-medium text-(--dash-tab-text)">نام مامور</th>
                        <th className="px-2 py-2.5 text-center text-xs font-medium text-(--dash-tab-text)">تعداد زباله</th>
                        <th className="px-2 py-2.5 text-center text-xs font-medium text-(--dash-tab-text)">تعداد نخاله</th>
                        <th className="px-2 py-2.5 text-center text-xs font-medium text-(--dash-tab-text)">وضعیت</th>
                        <th className="px-2 py-2.5 text-center text-xs font-medium text-(--dash-tab-text)">تاریخ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {editing.history.map((item, index) => {
                        const status = kindOf(item.kind);
                        return (
                          <tr key={index} className="border-b border-(--dash-border) !h-[50px]">
                            <td className="px-2 py-2.5 whitespace-nowrap">{item.agent}</td>
                            <td className="px-2 py-2.5 text-center whitespace-nowrap">
                              {formatAmount(item.garbageCount)}
                            </td>
                            <td className="px-2 py-2.5 text-center whitespace-nowrap">
                              {formatAmount(item.wasteCount)}
                            </td>
                            <td className="px-2 py-2.5 text-center">
                              <StatusChip className="!h-[20px] !pt-[6px] !text-[9px] !font-medium" tone={status.tone}>{status.label}</StatusChip>
                            </td>
                            <td className="px-2 py-2.5 text-center whitespace-nowrap" dir="ltr">
                              {item.date}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <section className="flex flex-col gap-3">
                <h3 className="flex items-center gap-1 text-[20px] font-medium text-(--dash-ink) my-4">
                  ویرایش زباله و نخاله
                </h3>
                <div className="grid grid-cols-2 gap-3 mb-[5px]">
                  <div className="flex flex-col gap-2.5">
                    <FieldLabel>تعداد سبد زباله</FieldLabel>
                    <FormTextField
                      hideLabel
                      inputMode="numeric"
                      label="تعداد سبد زباله"
                      pattern="[0-9]*"
                      placeholder="تعداد سبد زباله را وارد کنید"
                      value={garbageCount}
                      className="h-9! rounded-[10px]!"
                      onChange={(value) => setGarbageCount(value.replace(/[^0-9]/g, ""))}
                    />
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <FieldLabel>تعداد سبد نخاله</FieldLabel>
                    <FormTextField
                      hideLabel
                      inputMode="numeric"
                      label="تعداد سبد نخاله"
                      pattern="[0-9]*"
                      placeholder="تعداد سبد نخاله را وارد کنید"
                      value={wasteCount}
                      className="h-9! rounded-[10px]!"
                      onChange={(value) => setWasteCount(value.replace(/[^0-9]/g, ""))}
                    />
                  </div>
                </div>
              </section>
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
                  {updateWaste.isPending ? "در حال ثبت..." : "تایید"}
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
          if (!open && !deleteWaste.isPending) setConfirmDelete(false);
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="تایید حذف"
            className="max-w-[420px] rounded-[24px] bg-white p-5"
            dir="rtl"
          >
            <Modal.CloseTrigger className="start-auto end-5 top-5" />
            <Modal.Body className="flex flex-col gap-4 p-0">
              <p className="text-base font-medium text-(--dash-ink)">
                آیا از حذف این مورد زباله و نخاله مطمئن هستید؟
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  className="rounded-full px-6"
                  isDisabled={deleteWaste.isPending}
                  variant="secondary"
                  onPress={() => setConfirmDelete(false)}
                >
                  انصراف
                </Button>
                <Button
                  className="rounded-full bg-(--dash-danger) px-6 text-white"
                  isDisabled={deleteWaste.isPending}
                  onPress={remove}
                >
                  {deleteWaste.isPending ? "در حال حذف..." : "حذف"}
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
