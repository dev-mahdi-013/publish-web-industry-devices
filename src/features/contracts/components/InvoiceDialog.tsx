
import { Button, Modal, toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { FormTextField } from "@/shared/components/FormTextField";
import { formatNumberInput, sanitizeNumberInput } from "@/shared/hooks/useNumberField";
import { adjustInvoice, fetchInvoiceAdjustments, fetchInvoicePrint } from "../api/contracts.api";
import { formatAmount, type InvoiceRow } from "../data";
import { DataTable } from "@/shared/components/DataTable";

type InvoiceDialogProps = {
  row: InvoiceRow | null;
  onOpenChange: (isOpen: boolean) => void;
};

const cropInvoiceWhitespace = async (blob: Blob): Promise<Blob> => {
  let image: ImageBitmap | null = null;

  try {
    image = await createImageBitmap(blob);

    const width = image.width;
    const height = image.height;

    const contentHeight = Math.round(height * 0.68);
    const footerStart = Math.round(height * 0.92);
    const footerHeight = height - footerStart;
    const gap = Math.round(height * 0.015);

    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = contentHeight + gap + footerHeight;

    const context = canvas.getContext("2d");

    if (!context) return blob;

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.drawImage(
      image,
      0, 0, width, contentHeight,
      0, 0, width, contentHeight,
    );

    context.drawImage(
      image,
      0, footerStart, width, footerHeight,
      0, contentHeight + gap, width, footerHeight,
    );

    return await new Promise<Blob>((resolve) => {
      canvas.toBlob(
        (result) => resolve(result ?? blob),
        "image/png",
      );
    });
  } catch {
    return blob;
  } finally {
    image?.close();
  }
};

export function InvoiceDialog({ row, onOpenChange }: InvoiceDialogProps) {
  const isFinancial = useIsFinancialAgent();
  const queryClient = useQueryClient();
  const payments = row?.paymentList ?? [];
  const landId = row?.landId;
  const invoiceId = row?.invoiceId;
  const shortId = row?.shortId;
  const walletAdjustments = useQuery({
    queryKey: ["industry", "invoice-adjustments", landId, invoiceId, shortId, isFinancial],
    queryFn: () =>
      fetchInvoiceAdjustments(landId as string, invoiceId as string, shortId, isFinancial),
    enabled: Boolean(landId && invoiceId),
  });
  const apiAdjustments = row?.adjustments ?? [];
  const adjustments =
    apiAdjustments.length > 0 ? apiAdjustments : (walletAdjustments.data ?? []);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustType, setAdjustType] = useState<"1" | "2">("2");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustDescription, setAdjustDescription] = useState("");

  const [originalBlob, setOriginalBlob] = useState<Blob | null>(null);
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);
  const [isImage, setIsImage] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 1024px)").matches
      : true,
  );
  const [document, setDocument] = useState<{
    url: string;
    isImage: boolean;
  } | null>(null);

  const [isDocumentLoading, setIsDocumentLoading] = useState(false);
  const [documentError, setDocumentError] = useState<string | null>(null);

  // Track desktop/mobile so the cropped image only shows on desktop, even after resize.
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const handler = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!landId || !invoiceId) {
      setOriginalBlob(null);
      setCroppedBlob(null);
      setIsImage(false);
      setDocument(null);
      setDocumentError(null);
      setIsDocumentLoading(false);
      setAdjustOpen(false);
      setAdjustAmount("");
      setAdjustDescription("");
      return;
    }

    let isActive = true;

    setOriginalBlob(null);
    setCroppedBlob(null);
    setIsImage(false);
    setDocument(null);
    setDocumentError(null);
    setIsDocumentLoading(true);

    fetchInvoicePrint(landId, invoiceId, isFinancial)
      .then(async (blob) => {
        if (!isActive) return;

        const img = blob.type.startsWith("image/");
        setIsImage(img);
        setOriginalBlob(blob);

        if (img) {
          const cropped = await cropInvoiceWhitespace(blob);
          if (!isActive) return;
          setCroppedBlob(cropped);
        } else {
          setCroppedBlob(null);
        }
      })
      .catch((error) => {
        if (!isActive) return;

        setDocumentError(
          getErrorMessage(error, "دریافت فاکتور با خطا مواجه شد"),
        );
      })
      .finally(() => {
        if (isActive) setIsDocumentLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [landId, invoiceId, isFinancial]);

  // Build/rebuild the object URL when desktop/mobile changes.
  useEffect(() => {
    if (!originalBlob) {
      setDocument(null);
      return;
    }

    const blobToUse =
      isImage && isDesktop && croppedBlob ? croppedBlob : originalBlob;
    const url = URL.createObjectURL(blobToUse);
    setDocument({ url, isImage });

    return () => URL.revokeObjectURL(url);
  }, [originalBlob, croppedBlob, isImage, isDesktop]);

  const adjustmentMutation = useMutation({
    mutationFn: () =>
      adjustInvoice(invoiceId as string, {
        adjustType: Number(adjustType) as 1 | 2,
        amount: Number(sanitizeNumberInput(adjustAmount)),
        description: adjustDescription.trim(),
      }),
    onSuccess: () => {
      toast.success("اصلاحیه ثبت شد");
      queryClient.invalidateQueries({ queryKey: ["industry", "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["industry", "invoice-group-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["industry", "invoice-adjustments"] });
      queryClient.invalidateQueries({ queryKey: ["industry", "ledger"] });
      setAdjustOpen(false);
      setAdjustAmount("");
      setAdjustDescription("");
      onOpenChange(false);
    },
  });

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
          aria-label="مشاهده فاکتور"
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-2rem)] max-w-[1120px] overflow-y-auto rounded-[28px] bg-(--dash-track) p-5"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-5 top-5" />

          <Modal.Body className="flex flex-col p-0">
            <div className="flex flex-col gap-10 pt-6 lg:flex-row">
              <div className="flex flex-1 flex-col gap-4">
                <span className="flex items-center justify-start gap-2 text-sm text-[#A4A4A4]">
                  <span className="size-2 rounded-full bg-[#A4A4A4]" />
                  مشاهده فاکتور
                </span>

                {isDocumentLoading ? (
                  <div className="flex h-[420px] w-full items-center justify-center rounded-[20px] bg-white text-sm text-(--dash-muted)">
                    در حال دریافت فاکتور…
                  </div>
                ) : document?.isImage ? (
                  <img
                    alt="فاکتور"
                    className="mx-auto block h-auto w-full max-w-full rounded-[20px] bg-white"
                    src={document.url}
                  />
                ) : document ? (
                  <iframe
                    className="h-[560px] w-full rounded-[20px] bg-white"
                    src={document.url}
                    title="فاکتور"
                  />
                ) : (
                  <div className="flex h-[420px] w-full flex-col items-center justify-center gap-2 rounded-[20px] bg-white px-4 text-center">
                    <span className="text-sm text-(--dash-ink)">
                      عکس فاکتور یافت نشد
                    </span>

                    {documentError && (
                      <span className="text-xs text-(--dash-muted)">
                        {documentError}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="order-first flex flex-col gap-4 lg:order-none lg:w-[480px] lg:shrink-0">
                <span className="flex items-center justify-start gap-2 text-sm text-[#A4A4A4]">
                  <span className="size-2 rounded-full bg-[#A4A4A4]" />
                  لیست پرداختی ها
                </span>

                <DataTable
                  columns={["مبلغ", "تاریخ"]}
                  cellPaddingClassName="px-4"
                  emptyMessage="پرداختی برای این فاکتور ثبت نشده است."
                  headerDividers
                  scrollClassName="overflow-auto max-h-[500px]"
                  minWidthClassName="min-w-[300px]"
                  rows={payments.map((payment) => [
                    <span className="whitespace-nowrap text-(--dash-ink)">
                      {formatAmount(payment.amount)} ریال
                    </span>,
                    <span
                      className="whitespace-nowrap text-(--dash-muted)"
                      dir="ltr"
                    >
                      {payment.date}
                    </span>,
                  ])}
                />

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="flex items-center justify-start gap-2 text-sm text-[#A4A4A4]">
                    <span className="size-2 rounded-full bg-[#A4A4A4]" />
                    لیست اصلاحیه ها
                  </span>
                  {isFinancial && (
                    <Button
                      className="h-8 rounded-full bg-(--dash-action) px-4 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                      isDisabled={!invoiceId}
                      type="button"
                      onPress={() => {
                        setAdjustType("2");
                        setAdjustAmount("");
                        setAdjustDescription("");
                        setAdjustOpen(true);
                      }}
                    >
                      افزودن اصلاحیه
                    </Button>
                  )}
                </div>

                <DataTable
                  columns={["توضیحات", "تاریخ", "مبلغ", "توسط"]}
                  cellPaddingClassName="px-4"
                  emptyMessage="اصلاحیه‌ای برای این فاکتور ثبت نشده است."
                  headerDividers
                  scrollClassName="overflow-auto max-h-[300px]"
                  minWidthClassName="min-w-[420px]"
                  rows={adjustments.map((adjustment) => [
                    <span className="whitespace-nowrap text-(--dash-ink)">
                      {adjustment.description}
                    </span>,
                    <span
                      className="whitespace-nowrap text-(--dash-muted)"
                      dir="ltr"
                    >
                      {adjustment.date}
                    </span>,
                    <span className="whitespace-nowrap text-(--dash-ink)">
                      {formatAmount(adjustment.amount)} ریال
                    </span>,
                    <span className="whitespace-nowrap text-(--dash-ink)">
                      {adjustment.by}
                    </span>,
                  ])}
                />
              </div>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
    {adjustOpen && (
      <Modal.Backdrop
        isOpen
        variant="blur"
        onOpenChange={(open) => {
          if (!open && !adjustmentMutation.isPending) setAdjustOpen(false);
        }}
      >
        <Modal.Container placement="center">
          <Modal.Dialog
            aria-label="افزودن اصلاحیه"
            className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[420px] overflow-y-auto rounded-[20px] bg-white px-7 py-5 pb-7 min-[640px]:w-[calc(100vw-2rem)] min-[640px]:px-8 min-[640px]:py-6 min-[640px]:pb-8"
            dir="rtl"
          >
            <Modal.CloseTrigger className="start-auto end-5 top-5" />
            <Modal.Body className="flex flex-col gap-4 p-0 pt-1">
              <span className="flex items-center gap-2 text-start text-sm leading-none font-bold text-[#636363]">
                <span className="size-2 shrink-0 rounded-full bg-[#636363]" />
                افزودن اصلاحیه
              </span>
              <div className="mt-2 flex items-center gap-5">
                {([
                  { value: "1", label: "افزایشی", on: "bg-[#3DBE6E]", ring: "bg-[#00D26A]" },
                  { value: "2", label: "کاهشی", on: "bg-[#B30000]", ring: "bg-[#FF1A1A]" },
                ] as const).map((item) => {
                  const isActive = adjustType === item.value;
                  return (
                    <Button
                      key={item.value}
                      className={
                        isActive
                          ? `h-10 flex-1 rounded-[12px] pr-4! ${item.on} text-sm font-medium text-white`
                          : "h-10 flex-1 rounded-[12px] border border-(--dash-border) bg-white pr-4! text-sm font-medium text-(--dash-ink)"
                      }
                      type="button"
                      onPress={() => setAdjustType(item.value)}
                    >
                      <span className="flex w-full items-center justify-start gap-1.5">
                        {isActive ? (
                          <span
                            className={`flex size-4 shrink-0 items-center justify-center rounded-full ${item.ring}`}
                          >
                            <span className="size-1.5 rounded-full bg-white" />
                          </span>
                        ) : (
                          <span className="size-4 shrink-0 rounded-full bg-[#EBEBEC]" />
                        )}
                        {item.label}
                      </span>
                    </Button>
                  );
                })}
              </div>
              <div className="mt-2 mb-1 [&_label]:pr-2">
                <FormTextField
                  className="mx-[2px] h-9!"
                  inputMode="numeric"
                  label="مبلغ"
                  name="adjustAmount"
                  placeholder="123،342،352 ریال"
                  value={formatNumberInput(adjustAmount)}
                  onChange={(value) => setAdjustAmount(sanitizeNumberInput(value))}
                />
              </div>
              <div className="mb-1 [&_label]:pr-2">
                <FormTextField
                  className="mx-[2px] h-9!"
                  error={
                    adjustDescription.trim().length > 0 && adjustDescription.trim().length < 10
                      ? "توضیحات باید بین ۱۰ تا ۵۱۲ کاراکتر باشد"
                      : null
                  }
                  label="توضیحات"
                  maxLength={512}
                  name="adjustDescription"
                  placeholder="علت اصلاحیه"
                  value={adjustDescription}
                  onChange={setAdjustDescription}
                />
              </div>
              <div className="mt-2 flex items-center justify-end gap-3">
                <Button
                  className="rounded-full bg-(--dash-action) px-6 text-white disabled:cursor-not-allowed disabled:opacity-50"
                  isDisabled={
                    adjustmentMutation.isPending ||
                    sanitizeNumberInput(adjustAmount) === "" ||
                    adjustDescription.trim().length < 10
                  }
                  type="button"
                  onPress={() => adjustmentMutation.mutate()}
                >
                  {adjustmentMutation.isPending ? "در حال ثبت..." : "تایید"}
                </Button>
                <Button
                  className="rounded-full px-6"
                  isDisabled={adjustmentMutation.isPending}
                  variant="secondary"
                  onPress={() => setAdjustOpen(false)}
                >
                  لغو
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
