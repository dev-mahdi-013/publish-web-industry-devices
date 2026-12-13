import { Modal } from "@heroui/react";
import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/http";
import { fetchInvoicePrint } from "../api/contracts.api";
import { formatAmount, type InvoiceRow } from "../data";
import { DataTable } from "@/shared/components/DataTable";

type InvoiceDialogProps = {
  row: InvoiceRow | null;
  onOpenChange: (isOpen: boolean) => void;
};

/** «مشاهده فاکتور»: the invoice document opened from the print button of the invoices table. */
export function InvoiceDialog({ row, onOpenChange }: InvoiceDialogProps) {
  const payments = row?.paymentList ?? [];
  const landId = row?.landId;
  const invoiceId = row?.invoiceId;
  /** The print endpoint may answer with a PDF or a scanned image; each one is framed differently. */
  const [document, setDocument] = useState<{ url: string; isImage: boolean } | null>(null);
  const [isDocumentLoading, setIsDocumentLoading] = useState(false);
  const [documentError, setDocumentError] = useState<string | null>(null);

  useEffect(() => {
    if (!landId || !invoiceId) {
      setDocument(null);
      setDocumentError(null);
      setIsDocumentLoading(false);
      return;
    }

    let isActive = true;
    let objectUrl: string | null = null;

    setDocument(null);
    setDocumentError(null);
    setIsDocumentLoading(true);

    fetchInvoicePrint(landId, invoiceId)
      .then((blob) => {
        if (!isActive) return;
        objectUrl = URL.createObjectURL(blob);
        setDocument({ url: objectUrl, isImage: blob.type.startsWith("image/") });
      })
      .catch((error) => {
        if (!isActive) return;
        setDocumentError(getErrorMessage(error, "دریافت فاکتور با خطا مواجه شد"));
      })
      .finally(() => {
        if (isActive) setIsDocumentLoading(false);
      });

    return () => {
      isActive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [landId, invoiceId]);

  return (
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
          className="w-[calc(100vw-2rem)] max-w-[1120px] rounded-[28px] bg-(--dash-track) p-5"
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
                    className="mx-auto block h-auto w-full max-w-full rounded-[20px] bg-white object-contain"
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
                    <span className="text-sm text-(--dash-ink)">عکس فاکتور یافت نشد</span>
                    {documentError && (
                      <span className="text-xs text-(--dash-muted)">{documentError}</span>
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
                  minWidthClassName="min-w-[300px]"
                  rows={payments.map((payment) => [
                    <span className="whitespace-nowrap text-(--dash-ink)">
                      {formatAmount(payment.amount)} ریال
                    </span>,
                    <span className="whitespace-nowrap text-(--dash-muted)" dir="ltr">
                      {payment.date}
                    </span>,
                  ])}
                />
              </div>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
