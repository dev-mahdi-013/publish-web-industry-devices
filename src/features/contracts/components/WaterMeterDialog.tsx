import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/http";
import { industryHttp } from "@/lib/industry-http";
import { useIsFinancialAgent } from "@/shared/profile/useIsFinancialAgent";
import { Modal, Spinner } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { StatusChip } from "@/shared/components/StatusChip";
import { formatAmount, waterStatusByState, waterStatusStyles, type Contract, type WaterRow } from "../data";

type WaterMeterDialogProps = {
  row: WaterRow | null;
  contract?: Contract;
  onOpenChange: (isOpen: boolean) => void;
};

/** The signed url of a meter photo, fetched by the file name the reading stores. */
function useMeterImageUrl(imageId: string | undefined, isFinancial: boolean) {
  return useQuery({
    queryKey: ["industry", "meter-image", imageId, isFinancial],
    queryFn: async () => {
      const path = isFinancial
        ? `/financial/waterSewage/meterImage/${imageId}/getUrl`
        : `/tb/waterSewage/meterImage/${imageId}/getUrl`;
      const body = await industryHttp<{ data?: string }>(path, { envelope: true });
      return body?.data ?? null;
    },
    enabled: Boolean(imageId),
  });
}

type ChipTone = "highlight" | "success" | "muted";

const chipTones: Record<ChipTone, string> = {
  highlight:
    "border-(--dash-muted-faint) bg-(--dash-track) text-(--dash-muted)",
  success: "border-(--dash-success) bg-(--dash-success-tint) text-(--dash-success)",
  muted: "border-(--dash-border) bg-white text-(--dash-muted)",
};

function Chip({
  tone = "muted",
  className,
  children,
}: {
  tone?: ChipTone;
  className?: string;
  children: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full border px-2.5 py-1 text-micro leading-4 whitespace-nowrap",
        className ? className : chipTones[tone],
      )}
    >
      {children}
    </span>
  );
}

/** One label/value pair of the meter header. */
function Field({
  label,
  align = "start",
  className,
  children,
}: {
  label: string;
  align?: "start" | "center" | "end";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        className,
        align === "center"
          ? "items-start min-[640px]:items-center"
          : align === "end"
            ? "items-end"
            : "items-start",
      )}
    >
      <span className="text-caption text-(--dash-muted)">{label}</span>
      <div className="flex max-w-full min-w-0 items-center gap-2 text-sm text-(--dash-ink)">{children}</div>
    </div>
  );
}

/** A white card holding label/value rows, like the two panels of the design. */
function DetailList({ items }: { items: { label: string; value: string }[] }) {
  return (
    <section className="flex flex-1 flex-col gap-1 rounded-[20px] bg-white px-4 py-2">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center justify-between gap-4 border-b border-(--dash-border) py-2.5 last:border-b-0"
        >
          <span className="text-sm  whitespace-nowrap text-[#000] font-normal
          ">{item.label}</span>
          <span className="text-sm  text-[#18181B] ">
            {item.value}
          </span>
        </div>
      ))}
    </section>
  );
}

/** «مشاهده کنتور»: the meter reading card opened from the water table action button. */
export function WaterMeterDialog({ row, contract, onOpenChange }: WaterMeterDialogProps) {
  const isFinancial = useIsFinancialAgent();
  const { data: imageUrl, isLoading: isImageLoading, error: imageError } = useMeterImageUrl(
    row?.imageId,
    isFinancial,
  );
  const rial = (amount: number | undefined) => `${formatAmount(amount ?? 0)} ریال`;

  const consumptionItems = row
    ? [
        { label: "کارکرد قبلی", value: formatAmount(row.previous) },
        { label: "کارکرد فعلی", value: formatAmount(row.current) },
        { label: "مصرف آب", value: formatAmount(row.consumption) },
        { label: "مصرف مازاد", value: formatAmount(row.excess) },
        { label: "ثبت شده توسط", value: row.agent },
        { label: "تاریخ ایجاد", value: row.date },
        { label: "آبونمان", value: rial(row.subscription) },
        { label: "هزینه مصرف آب", value: rial(row.waterCost) },
        { label: "هزینه مازاد مصرف آب", value: rial(row.excessCost) },
      ]
    : [];

  const branchItems = row
    ? [
        { label: "آبونمان نگهداری شبکه", value: rial(row.netSubscription) },
        { label: "تولید پساب انسانی", value: formatAmount(row.humanWaste ?? 0) },
        { label: "تولید پساب صنعتی", value: formatAmount(row.industrialWaste ?? 0) },
        { label: "هزینه دفع پساب انسانی", value: rial(row.humanWasteCost) },
        { label: "هزینه دفع پساب صنعتی", value: rial(row.industrialWasteCost) },
        { label: "جریمه آلایندگی", value: rial(row.pollutionFines) },
        { label: "هزینه دفع فاضلاب", value: rial(row.sewageCost) },
        { label: "تعداد اخطارهای فاضلاب", value: formatAmount(row.alerts ?? 0) },
      ]
    : [];

  const waterStatus = row?.state !== undefined ? waterStatusByState[row.state] : undefined;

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
          aria-label="مشاهده کنتور"
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[1080px] overflow-y-auto rounded-[24px] bg-(--dash-track) p-4 min-[640px]:w-[calc(100vw-2rem)] min-[640px]:rounded-[28px] min-[640px]:p-5"
          dir="rtl"
        >
          <Modal.CloseTrigger className="start-auto end-5 top-5" />

          <Modal.Body className="flex flex-col p-0">
            <div className="flex flex-col gap-6 pt-4 min-[640px]:gap-8 min-[640px]:pt-6 lg:flex-row-reverse lg:gap-10">
              <div className="flex flex-1 flex-col gap-4">
                <span className="flex items-center justify-start gap-2 text-sm text-[#A4A4A4]">
                  <span className="size-2 rounded-full bg-[#A4A4A4]" />
                  مشاهده قبض
                </span>
                <div className="flex flex-col gap-5">
                  <div className="mt-3 grid grid-cols-2 gap-4 min-[640px]:grid-cols-3 min-[640px]:gap-5">
                    <Field label="مالک">
                      <span className="text-lg">{contract?.owner ?? row?.owner ?? "——"}</span>
                    </Field>
                    <Field align="center" label="وضعیت">
                      {/* Same pill as the «وضعیت» column of the readings table. */}
                      <StatusChip
                        className="h-5 w-20 px-0 py-0"
                        tone={waterStatus ? waterStatusStyles[waterStatus].tone : "neutral"}
                      >
                        {waterStatus ? waterStatusStyles[waterStatus].label : "——"}
                      </StatusChip>
                    </Field>
                    <Field className="col-span-2 min-[640px]:col-span-1" label="شماره / کد ملی">
                      <span className="text-lg" dir="ltr">
                        {contract?.ownerNationalId ?? row?.ownerNationalId ?? "——"}
                      </span>
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 gap-4 min-[640px]:grid-cols-4 min-[640px]:gap-5">
                    <Field className="min-w-0" label="سایز انشعابات">
                      <div className="flex shrink-0 gap-2">
                        <span
                          className="flex h-[18px] justify-center rounded-b-[10px] border border-t border-(--dash-ink) bg-(--dash-share-tint) px-2 pt-[2px] text-xs whitespace-nowrap"
                          dir="ltr"
                        >
                          {row?.branchDisplaySize ?? "——"}
                        </span>
                      <span
                          className="flex h-[18px] items-center rounded-t-[10px] border border-(--dash-ink) bg-(--dash-share-size-tint) px-2 pt-[6px] pb-1 text-xs whitespace-nowrap"
                          dir="ltr"
                        >
                          {row?.branchSize ?? "——"}
                        </span>
                      </div>
                    </Field>
                    <Field label="تعداد پرسنل">
                      <span className="text-2xl">{contract?.ownerEmployees ?? row?.ownerEmployees ?? row?.personCount ?? 0}</span> نفر
                    </Field>
                    <Field label="وضعیت کنتور">
                      {row?.isBroken ? (
                        <Chip tone="highlight">خراب</Chip>
                      ) : row?.isReset ? (
                        <Chip tone="highlight">ریست کنتور</Chip>
                      ) : (
                        <Chip tone="success">سالم</Chip>
                      )}
                    </Field>
                    <Field label="اولین آیتم کنتورخوانی">
                      {row?.isFirst ? <Chip tone="success">هست</Chip> : <Chip tone="highlight">نیست</Chip>}
                    </Field>
                  </div>
                </div>

                <div className="flex flex-col items-stretch gap-4 min-[640px]:flex-row">
                  <DetailList items={consumptionItems} />
                  <DetailList items={branchItems} />
                </div>
              </div>

              <div className="flex flex-col gap-4 min-[640px]:gap-5 lg:w-[400px] lg:shrink-0">
                <span className="flex items-center justify-start gap-2 text-sm text-[#A4A4A4]">
                  <span className="size-2 rounded-full bg-[#A4A4A4]" />
                  مشاهده کنتور
                </span>
                {isImageLoading ? (
                  <div className="flex h-[220px] w-full items-center justify-center gap-2 rounded-[20px] bg-white text-label text-(--dash-muted) min-[640px]:h-[280px] lg:h-auto lg:flex-1">
                    <Spinner size="sm" />
                    در حال دریافت تصویر...
                  </div>
                ) : (
                  imageUrl ? (
                    <img
                      alt="کنتور آب"
                      className="h-[220px] w-full rounded-[20px] object-cover min-[640px]:h-[280px] lg:h-auto lg:flex-1"
                      src={imageUrl}
                    />
                  ) : (
                    <div className="flex h-[220px] w-full flex-col items-center justify-center gap-2 rounded-[20px] bg-white px-4 text-center min-[640px]:h-[280px] lg:h-auto lg:flex-1">
                      <span className="text-sm text-(--dash-ink)">عکس کنتور یافت نشد</span>
                      <span className="text-xs text-(--dash-muted)">
                        {imageError
                          ? getErrorMessage(imageError, "دریافت تصویر کنتور با خطا مواجه شد")
                          : "برای این کنتورخوانی تصویری ثبت نشده است"}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
