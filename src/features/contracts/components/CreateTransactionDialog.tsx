import { Button, Modal, Radio, RadioGroup, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { formatNumberInput, sanitizeNumberInput } from "@/shared/hooks/useNumberField";
import { createLandWalletTransaction } from "../api/contracts.api";

const transactionTypes = [
  { value: 2, label: "برداشت" },
  { value: 1, label: "واریز" },
] as const;

/** «ایجاد تراکنش»: a manual deposit or withdrawal on the contract wallet. */
export function CreateTransactionDialog({
  isOpen,
  landId,
  contractCode,
  onOpenChange,
}: {
  isOpen: boolean;
  landId: string | null;
  contractCode: string;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [transactionType, setTransactionType] = useState<1 | 2>(1);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setTransactionType(1);
    setAmount("");
    setDescription("");
  }, [isOpen]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!landId) throw new Error("قرارداد پیدا نشد");
      return createLandWalletTransaction(landId, {
        transactionType,
        amount: Number(sanitizeNumberInput(amount)),
        description: description.trim(),
      });
    },
    onSuccess: () => {
      toast.success("تراکنش ثبت شد");
      queryClient.invalidateQueries({ queryKey: ["industry", "ledger", landId] });
      queryClient.invalidateQueries({ queryKey: ["industry", "land", contractCode] });
      queryClient.invalidateQueries({ queryKey: ["industry", "lands"] });
      onOpenChange(false);
    },
  });

  const canSubmit =
    !mutation.isPending && sanitizeNumberInput(amount) !== "" && description.trim() !== "";

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => {
        if (!open) onOpenChange(false);
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="تراکنش جدید"
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[420px] overflow-y-auto rounded-[24px] bg-white p-4 min-[640px]:w-[calc(100vw-2rem)] min-[640px]:rounded-[28px] min-[640px]:p-5"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-5 top-5" />
          <Modal.Body className="flex flex-col gap-4 p-0 pt-2 pb-3">
            <span className="flex items-center gap-1.5 text-sm font-bold text-[#636363]">
              <span className="size-2 rounded-full bg-[#636363]" />
              تراکنش جدید
            </span>
            <label className="mt-2 flex flex-col gap-2">
              <span className="text-sm text-(--dash-ink)">مبلغ تراکنش (ریال)</span>
              <input
                aria-label="مبلغ تراکنش (ریال)"
                className="h-10 w-full rounded-[11px] bg-(--field-muted) px-3 text-sm text-(--dash-ink) outline-none placeholder:text-(--dash-muted)"
                dir="ltr"
                inputMode="numeric"
                placeholder="پیشینه آوران نوین"
                value={formatNumberInput(amount)}
                onChange={(event) => setAmount(sanitizeNumberInput(event.target.value))}
              />
            </label>
            <label className="mt-2 flex flex-col gap-2">
              <span className="text-sm text-(--dash-ink)">توضیحات</span>
              <input
                aria-label="توضیحات"
                className="h-10 w-full rounded-[11px] bg-(--field-muted) px-3 text-sm text-(--dash-ink) outline-none placeholder:text-(--dash-muted)"
                dir="ltr"
                placeholder="078382472"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            <div className="flex items-center justify-between gap-4 mt-3">
            <RadioGroup
              aria-label="نوع تراکنش"
              className="flex flex-row items-center gap-6 [&_[data-slot=radio]]:mt-0!"
              value={String(transactionType)}
              onChange={(value) => setTransactionType(value === "2" ? 2 : 1)}
            >
              {transactionTypes.map((item) => (
                <Radio key={item.value} value={String(item.value)}>
                  <Radio.Content className="flex items-center gap-2 text-sm text-(--dash-ink)">
                    <Radio.Control className="[--field-background:#EBEBEC]">
                      <Radio.Indicator />
                    </Radio.Control>
                    {item.label}
                  </Radio.Content>
                </Radio>
              ))}
            </RadioGroup>
            <div className="flex items-center gap-2">
              <Button
                className="h-9 rounded-full bg-(--dash-action) px-6 text-sm font-medium text-white"
                isDisabled={!canSubmit}
                type="button"
                onPress={() => mutation.mutate()}
              >
                {mutation.isPending ? "در حال ثبت..." : "ثبت"}
              </Button>
              <Button
                className="h-9 rounded-full bg-(--field-muted) px-5 text-sm text-(--dash-action)"
                isDisabled={mutation.isPending}
                type="button"
                onPress={() => onOpenChange(false)}
              >
                لغو
              </Button>
            </div>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
