import { Button, Modal, toast } from "@heroui/react";
import { useEffect, useState } from "react";
import type { TechnicalWaterBillRow } from "../api/technical-water-sewage.api";
import {
  useDeleteTechnicalWaterBill,
  useMeterImageUrl,
  useUpdateTechnicalWaterBill,
  useUploadMeterImage,
} from "../hooks/useTechnicalWaterSewage";
import { MeterFields, SummaryField } from "./TechnicalWaterSewageDialogParts";
import {
  SHOW_WATER_SEWAGE_COST_PREVIEW,
  WaterSewageCostPreview,
} from "./WaterSewageCostPreview";

export function TechnicalWaterSewageEditDialog({
  editing,
  onOpenChange,
}: {
  editing: TechnicalWaterBillRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isOpen = editing !== null;
  const [meterNumber, setMeterNumber] = useState("");
  const [resetMeter, setResetMeter] = useState(false);
  const [brokenMeter, setBrokenMeter] = useState(false);
  const [manualUsage, setManualUsage] = useState("");
  const [imageId, setImageId] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDownloadingImage, setDownloadingImage] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  const meterImageUrl = useMeterImageUrl(imageId);
  const uploadImage = useUploadMeterImage();
  const updateBill = useUpdateTechnicalWaterBill();
  const deleteBill = useDeleteTechnicalWaterBill();

  useEffect(() => {
    if (uploadedFile) {
      const url = URL.createObjectURL(uploadedFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(meterImageUrl.data ?? "");
    return undefined;
  }, [uploadedFile, meterImageUrl.data]);

  useEffect(() => {
    if (!isOpen) return;
    setMeterNumber(editing ? String(editing.current ?? "") : "");
    setResetMeter(editing?.isReset ?? false);
    setBrokenMeter(editing?.isBroken ?? false);
    setManualUsage(editing && editing.manualUsage ? String(editing.manualUsage) : "");
    setImageId(editing?.imageId ?? "");
    setUploadedFile(null);
    setDownloadingImage(false);
    setConfirmDelete(false);
  }, [isOpen, editing]);

  const needsManual = resetMeter || brokenMeter;
  const waterUsage = needsManual
    ? Number(manualUsage || 0)
    : Math.max(0, Number(meterNumber || 0) - (editing?.previous ?? 0));
  const isPending = updateBill.isPending || deleteBill.isPending;
  const canSubmit =
    meterNumber.trim() !== "" &&
    (!needsManual || manualUsage.trim() !== "") &&
    imageId !== "" &&
    !isPending &&
    !uploadImage.isPending;

  const close = () => {
    setConfirmDelete(false);
    onOpenChange(false);
  };

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      const uploaded = await uploadImage.mutateAsync(file);
      if (uploaded) {
        setImageId(uploaded);
        setUploadedFile(file);
      }
    } catch {
      return;
    }
  };

  const downloadImage = async () => {
    if (!imageId) return;
    const openInNewTab = (href: string) => {
      const link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    };
    if (uploadedFile) {
      const objectUrl = URL.createObjectURL(uploadedFile);
      openInNewTab(objectUrl);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      return;
    }
    setDownloadingImage(true);
    try {
      const url = meterImageUrl.data ?? (await meterImageUrl.refetch()).data;
      if (!url) {
        toast.danger("دریافت تصویر کنتور با خطا مواجه شد");
        return;
      }
      openInNewTab(url);
    } catch {
      toast.danger("دریافت تصویر کنتور با خطا مواجه شد");
    } finally {
      setDownloadingImage(false);
    }
  };

  const submit = () => {
    if (!canSubmit || !editing) return;
    updateBill.mutate(
      {
        itemId: editing.id,
        payload: {
          landId: editing.landId,
          branchId: editing.branchId ?? "",
          meterNumber: Number(meterNumber),
          meterIsBroken: brokenMeter,
          manualUsage: needsManual ? Number(manualUsage) : 0,
          resetMeter,
          meterImage: imageId,
        },
      },
      { onSuccess: close },
    );
  };

  const remove = () => {
    if (!editing) return;
    deleteBill.mutate(editing.id, { onSuccess: close });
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
            aria-label="ویرایش کنتور"
            className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[466px] overflow-hidden rounded-[24px] bg-white p-4 min-[640px]:w-[calc(100vw-2rem)] min-[640px]:rounded-[28px] min-[640px]:p-6"
            dir="rtl"
          >
            <Modal.CloseTrigger className="start-auto end-5 top-5" />
            <Modal.Header>
              <Modal.Heading className="text-[20px] font-bold text-(--dash-ink)">
                ویرایش کنتور
              </Modal.Heading>
            </Modal.Header>

            <Modal.Body className="mt-7 flex flex-col gap-6 p-0 ps-[2px] pe-[2px] lg:min-h-[220px]">
              <section className="flex flex-col gap-3">
                <h3 className="flex items-center gap-1 text-sm font-medium text-(--dash-ink)">
                  <span className="size-[7px] rounded-full bg-(--dash-section-dot)" />
                  واحد صنعتی
                </h3>
                <div className="grid grid-cols-2 overflow-hidden rounded-[14px] bg-(--dash-track) [&>*]:relative [&>*+*]:before:absolute [&>*+*]:before:start-0 [&>*+*]:before:top-1/2 [&>*+*]:before:h-1/2 [&>*+*]:before:w-px [&>*+*]:before:-translate-y-1/2 [&>*+*]:before:bg-white">
                  <SummaryField label="نام واحد صنعتی" value={editing?.company ?? "——"} />
                  <SummaryField label="کد تفصیلی" value={editing?.code ?? "——"} />
                </div>
              </section>

              <section className="flex flex-col gap-3">
                <h3 className="flex items-center gap-1 text-sm font-medium text-(--dash-ink)">
                  <span className="size-[7px] rounded-full bg-(--dash-section-dot)" />
                  انشعاب آب
                </h3>
                <div className="grid grid-cols-2 overflow-hidden rounded-[14px] bg-(--dash-track) [&>*]:relative [&>*+*]:before:absolute [&>*+*]:before:start-0 [&>*+*]:before:top-1/2 [&>*+*]:before:h-1/2 [&>*+*]:before:w-px [&>*+*]:before:-translate-y-1/2 [&>*+*]:before:bg-white">
                  <SummaryField
                    label="سایز انشعاب"
                    value={editing?.branchDisplaySize ?? "——"}
                  />
                  <SummaryField
                    label="آخرین قرائت"
                    value={editing ? String(editing.previous) : "——"}
                  />
                </div>
              </section>

              <section className="flex flex-col gap-3">
                <h3 className="flex items-center gap-1 text-sm font-medium text-(--dash-ink)">
                  <span className="size-[7px] rounded-full bg-(--dash-section-dot)" />
                  اطلاعات کنتور
                </h3>
                {SHOW_WATER_SEWAGE_COST_PREVIEW && (
                  <WaterSewageCostPreview
                    branchSize={editing?.branchSize ?? 0}
                    enabled={isOpen && editing !== null}
                    landMeterage={0}
                    permittedWaterUsage={0}
                    personsCount={editing?.personCount ?? 0}
                    warnCount={editing?.alerts ?? 0}
                    waterUsage={waterUsage}
                  />
                )}
                <MeterFields
                  brokenMeter={brokenMeter}
                  imageId={imageId}
                  imageUrl={previewUrl}
                  isDownloadingImage={isDownloadingImage}
                  isUploadingImage={uploadImage.isPending}
                  manualUsage={manualUsage}
                  meterNumber={meterNumber}
                  resetMeter={resetMeter}
                  onBrokenMeterChange={setBrokenMeter}
                  onDownloadImage={() => void downloadImage()}
                  onManualUsageChange={setManualUsage}
                  onMeterNumberChange={setMeterNumber}
                  onPickImage={(file) => void pickImage(file)}
                  onResetMeterChange={setResetMeter}
                />
              </section>
            </Modal.Body>

            <Modal.Footer className="mt-6 flex flex-wrap items-center justify-between gap-3">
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
                  {isPending ? "در حال ثبت..." : "تایید"}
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
          if (!open && !deleteBill.isPending) setConfirmDelete(false);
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
                آیا از حذف این کنتورخوانی مطمئن هستید؟
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  className="rounded-full px-6"
                  isDisabled={deleteBill.isPending}
                  variant="secondary"
                  onPress={() => setConfirmDelete(false)}
                >
                  انصراف
                </Button>
                <Button
                  className="rounded-full bg-(--dash-danger) px-6 text-white"
                  isDisabled={deleteBill.isPending}
                  onPress={remove}
                >
                  {deleteBill.isPending ? "در حال حذف..." : "حذف"}
                </Button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
