import { Button, Modal, Spinner, toast } from "@heroui/react";
import { EyeIcon } from "@solar-icons/react/linear/eye";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { FormTextField } from "@/shared/components/FormTextField";
import { MobileField } from "@/shared/components/MobileFeed";
import { StatusChip } from "@/shared/components/StatusChip";
import { formatNumberInput, sanitizeNumberInput } from "@/shared/hooks/useNumberField";
import { fetchPayReceiptImageUrl, operatePayReceipt } from "../api/contracts.api";
import {
  formatAmount,
  payReceiptStatusStyles,
  type PayReceiptRow,
} from "../data";

type PaymentsTableProps = {
  rows: PayReceiptRow[];
  isLoading?: boolean;
  hiddenColumns?: Set<number>;
  onViewReceipt: (row: PayReceiptRow) => void;
};

/** «پرداخت‌های انجام شده»: the payment receipts the companies sent for the contract. */
export function PaymentsTable({ rows: source, isLoading, hiddenColumns, onViewReceipt }: PaymentsTableProps) {
  const cellsOf = (list: PayReceiptRow[]) =>
    list.map((row) => {
      const status = payReceiptStatusStyles[row.status];

      return [
        <span className="whitespace-nowrap">{row.bank}</span>,
        <span className="whitespace-nowrap" dir="ltr">
          {row.trackingNum}
        </span>,
        <StatusChip tone={status.tone}>{status.label}</StatusChip>,
        <span className="whitespace-nowrap">
          {row.amount === null ? "——" : `${formatAmount(row.amount)} ریال`}
        </span>,
        <span className="whitespace-nowrap" dir="ltr">
          {row.sentAt}
        </span>,
        <span className="whitespace-nowrap" dir="ltr">
          {row.approvedAt}
        </span>,
        <ActionIconButton label="مشاهده رسید" onClick={() => onViewReceipt(row)}>
          <EyeIcon aria-hidden className="size-4 text-white" />
        </ActionIconButton>,
      ];
    });

  return (
    <DataTable
      emptyMessage="پرداختی برای این قرارداد ثبت نشده است."
      hiddenColumns={hiddenColumns}
      isLoading={isLoading}
      columns={[
        "بانک",
        "شماره تراکنش",
        "وضعیت",
        "مبلغ رسید تایید شده",
        "تاریخ ارسال",
        "تاریخ تایید / رد",
        "مشاهده رسید",
      ]}
      headerDividers
      minWidthClassName="min-w-[980px]"
      rows={cellsOf(source)}
    />
  );
}

/** The same receipt as a card, for the mobile layout of the pay-receipts page. */
export function PayReceiptCard({
  row,
  onViewReceipt,
}: {
  row: PayReceiptRow;
  onViewReceipt: (row: PayReceiptRow) => void;
}) {
  const status = payReceiptStatusStyles[row.status];

  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="بانک" value={row.bank} />
        <MobileField isBold isLtr label="شماره تراکنش" value={row.trackingNum} />
        <div className="flex items-center justify-between gap-3">
          <span className="shrink-0 text-caption text-(--dash-muted)">وضعیت</span>
          <StatusChip tone={status.tone}>{status.label}</StatusChip>
        </div>
        <MobileField
          label="مبلغ رسید تایید شده"
          value={row.amount === null ? "——" : `${formatAmount(row.amount)} ریال`}
        />
        <MobileField isLtr label="تاریخ ارسال" value={row.sentAt} />
        <MobileField isLtr label="تاریخ تایید / رد" value={row.approvedAt} />
      </div>

      <div className="flex items-center justify-end">
        <ActionIconButton label="مشاهده رسید" onClick={() => onViewReceipt(row)}>
          <EyeIcon aria-hidden className="size-4 text-white" />
        </ActionIconButton>
      </div>
    </article>
  );
}

function usePayReceiptImageUrl(row: PayReceiptRow | null) {
  return useQuery({
    queryKey: ["industry", "pay-receipt-image", row?.landId, row?.id],
    queryFn: () => fetchPayReceiptImageUrl(row?.landId ?? "", row?.id ?? ""),
    enabled: Boolean(row?.landId && row?.id && row?.imageId),
  });
}

/** A grey pill of «اطلاعات ثبت شده»: label on the right, value on the left. */
function InfoPill({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex h-[38px] shrink-0 items-center justify-between gap-4 rounded-full bg-[#f2f2f2] px-5 text-xs">
      <span className="text-[#a4a4a4]">{label}</span>
      <span className="text-[#333]" dir="ltr">{value || "——"}</span>
    </div>
  );
}

/** «مشاهده رسید»: the receipt image and its accept/reject form. */
export function PayReceiptDialog({
  row,
  onOpenChange,
}: {
  row: PayReceiptRow | null;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const { data: imageUrl, isLoading, error } = usePayReceiptImageUrl(row);
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);
  const [pendingAction, setPendingAction] = useState<"Accept" | "Reject" | null>(null);
  const isPendingState = row?.status === "pending";

  useEffect(() => {
    setAmount(row?.amount == null ? "" : formatNumberInput(String(row.amount)));
    setDescription("");
    setIsRejecting(false);
    setPendingAction(null);
  }, [row?.id, row?.amount]);

  const operation = useMutation({
    mutationFn: (type: "Accept" | "Reject") => {
      if (!row) throw new Error("رسید پیدا نشد");
      if (type === "Accept") {
        const digits = sanitizeNumberInput(amount);
        return operatePayReceipt(row.landId, row.id, {
          type: "Accept",
          data: { amount: Number(digits) },
        });
      }
      return operatePayReceipt(row.landId, row.id, {
        type: "Reject",
        data: { description: description.trim() || undefined },
      });
    },
    onSuccess: (_, type) => {
      toast.success(type === "Accept" ? "رسید تایید شد" : "رسید رد شد");
      queryClient.invalidateQueries({ queryKey: ["industry", "pay-receipts"] });
      queryClient.invalidateQueries({ queryKey: ["industry", "pay-receipts-page"] });
      queryClient.invalidateQueries({ queryKey: ["industry", "pay-receipt-image"] });
      queryClient.invalidateQueries({ queryKey: ["industry", "ledger"] });
      setPendingAction(null);
      onOpenChange(false);
    },
  });

  const status = row ? payReceiptStatusStyles[row.status] : null;
  const buttonClass = "h-10 rounded-full px-7 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50";
  const placeholder = "flex size-full items-center justify-center gap-2 rounded-2xl bg-[#f2f2f2] p-4 text-center text-sm text-(--dash-muted)";

  return (
    <>
    <Modal.Backdrop
      isOpen={row !== null}
      variant="blur"
      onOpenChange={(isOpen) => {
        if (!isOpen) onOpenChange(false);
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="تأیید یا رد رسید ارسال شده"
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[1170px] overflow-y-auto rounded-[24px] bg-white p-4 lg:p-7"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-4 top-5" />
          <Modal.Body className="flex flex-col gap-6 p-0 lg:h-[min(840px,calc(100dvh-5rem))] lg:flex-row-reverse lg:gap-[74px]">
            <div className="flex flex-1 flex-col gap-4 pt-10 lg:overflow-y-auto lg:ps-0 lg:pe-4 lg:pt-3">
              <h2 className="mb-2 text-xl font-bold text-black">تأیید / رد رسید ارسال شده</h2>
              <span className="flex items-center gap-2 text-sm text-[#a4a4a4]">
                <span className="size-1.5 rounded-full bg-[#a4a4a4]" />
                اطلاعات ثبت شده
              </span>
              <InfoPill label="نام بانک" value={row?.bank} />
              <InfoPill label="شماره پیگیری" value={row?.trackingNum} />

              <label className="mt-2 flex flex-col gap-3 text-sm font-medium text-black">
                <span className="px-2 text-sm">مبلغ رسید</span>
                <span className="flex h-10 items-center gap-1 rounded-2xl bg-[#ebebeb] mx-2 px-2 font-normal focus-within:outline-2 focus-within:outline-(--dash-action)" dir="ltr">
                  <input
                    className="bg-transparent text-left outline-none [field-sizing:content] px-[2px]"
                    dir="ltr"
                    inputMode="numeric"
                    name="amount"
                    placeholder="0"
                    readOnly={!isPendingState}
                    value={amount}
                    onChange={(event) =>
                      setAmount(formatNumberInput(sanitizeNumberInput(event.target.value)))
                    }
                  />
                </span>
              </label>

              {isPendingState ? (
                <>
                  {isRejecting && (
                    <div className="mt-2 mx-2 text-black [&_label]:text-sm [&_label]:font-medium [&_label]:text-black">
                      <FormTextField
                        autoFocus
                        label="دلیل رد (اختیاری)"
                        name="description"
                        value={description}
                        className="px-2"
                        onChange={setDescription}
                      />
                    </div>
                  )}
                  <div className="mt-2 flex items-center gap-4">
                    <Button
                      className={`${buttonClass} bg-(--dash-action)`}
                      isDisabled={operation.isPending || sanitizeNumberInput(amount) === ""}
                      type="button"
                      onPress={() => setPendingAction("Accept")}
                    >
                      تأیید
                    </Button>
                    <Button
                      className={`${buttonClass} bg-(--dash-danger)`}
                      isDisabled={operation.isPending}
                      type="button"
                      onPress={() => (isRejecting ? setPendingAction("Reject") : setIsRejecting(true))}
                    >
                      {isRejecting ? "ثبت رد" : "رد رسید"}
                    </Button>
                  </div>
                </>
              ) : (
                status && <StatusChip className="self-start" tone={status.tone}>{status.label}</StatusChip>
              )}
            </div>

            <div className="h-[420px] shrink-0 lg:h-full lg:w-[598px] lg:max-w-[55%]">
              {!row?.imageId ? (
                <div className={placeholder}>برای این تراکنش تصویری ثبت نشده است</div>
              ) : isLoading ? (
                <div className={placeholder}>
                  <Spinner size="sm" />
                  در حال دریافت تصویر...
                </div>
              ) : imageUrl ? (
                <a className="block size-full" href={imageUrl} rel="noreferrer" target="_blank" title="مشاهده اندازه کامل">
                  <img alt="رسید پرداخت" className="size-full rounded-2xl bg-[#f2f2f2] object-contain" src={imageUrl} />
                </a>
              ) : (
                <div className={placeholder}>
                  {getErrorMessage(error, "دریافت تصویر رسید با خطا مواجه شد")}
                </div>
              )}
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
    {pendingAction !== null && (
      <Modal.Backdrop
        isOpen
        variant="blur"
        onOpenChange={(open) => {
          if (!open && !operation.isPending) setPendingAction(null);
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="تایید عملیات"
            className="max-w-[420px] rounded-[24px] bg-white p-5"
            dir="rtl"
          >
            <Modal.Body className="flex flex-col gap-4 p-0">
              <p className="text-base font-medium text-(--dash-ink)">
                {pendingAction === "Accept"
                  ? "آیا از تأیید این رسید مطمئن هستید؟"
                  : "آیا از رد این رسید مطمئن هستید؟"}
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  className="rounded-full px-6"
                  isDisabled={operation.isPending}
                  variant="secondary"
                  onPress={() => setPendingAction(null)}
                >
                  لغو
                </Button>
                <Button
                  className={`rounded-full px-6 text-white ${pendingAction === "Accept" ? "bg-(--dash-action)" : "bg-(--dash-danger)"}`}
                  isDisabled={operation.isPending}
                  onPress={() => operation.mutate(pendingAction)}
                >
                  {operation.isPending ? "در حال انجام..." : "تأیید"}
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    )}
    </>
  );
}
