import { Button, InputOTP, Modal, ProgressBar, REGEXP_ONLY_DIGITS, Spinner, toast } from "@heroui/react";
import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import { getLocalTimeZone, today } from "@internationalized/date";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatJalali } from "@/lib/date";
import { sanitizeDigitsInput } from "@/lib/digits";
import { ApiError } from "@/lib/http";
import { DateTimeBadges } from "@/shared/components/DateTimeBadges";
import { FormTextField } from "@/shared/components/FormTextField";
import { PersianDateField } from "@/shared/components/PersianDateField";
import { fetchBulkState, generateInvoices, sendInvoiceOtp } from "../api/invoice-groups.api";

const invoiceTypes = [
  { value: "1", label: "آب و فاضلاب" },
  { value: "2", label: "خدمات ماهیانه و زباله" },
] as const;

const OTP_SECONDS = 300;

const EMPTY_DATE = "——";

function jalaliOrDash(isoDate: string) {
  const formatted = formatJalali(isoDate);
  return formatted === "------" ? EMPTY_DATE : formatted;
}

function SummaryField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-[104px] flex-col items-start gap-2 text-start">
      <span className="text-[11px] text-[#71717A]">{label}</span>
      {children}
    </div>
  );
}

function SummaryDate({ isReady, value }: { isReady: boolean; value: string }) {
  if (!isReady)
    return (
      <span className="inline-flex h-7 w-[104px] items-center justify-start rounded-[10px] bg-[#F4F4F5] px-2.5">
        <img alt="" aria-hidden className="size-3 opacity-60" src={calendarIconUrl} />
      </span>
    );
  return (
    <DateTimeBadges
      date={value}
      dateClassName="rounded-[10px] bg-[#EDEDEF]! px-2.5 py-1.5 text-xs text-(--dash-ink)!"
    />
  );
}

type Summary = {
  periodNumber: number;
  invoiceDate: string;
  fromDate: string;
  toDate: string;
  paymentDeadline: string;
  count: number;
};

function RefreshIcon() {
  return (
    <svg aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path
        d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function clockLabel(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function IssueInvoiceDialog({
  isOpen,
  defaultInvoiceType,
  onOpenChange,
}: {
  isOpen: boolean;
  defaultInvoiceType: "1" | "2";
  onOpenChange: (isOpen: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [invoiceType, setInvoiceType] = useState<"1" | "2">(defaultInvoiceType);
  const [invoiceDate, setInvoiceDate] = useState("");
  const [paymentDeadline, setPaymentDeadline] = useState("");
  const [period, setPeriod] = useState("");
  const [code, setCode] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [isSent, setIsSent] = useState(false);
  const [touchedPeriod, setTouchedPeriod] = useState(false);
  const [phase, setPhase] = useState<"form" | "generating" | "done">("form");
  const [summary, setSummary] = useState<Summary>({
    periodNumber: 0,
    invoiceDate: EMPTY_DATE,
    fromDate: EMPTY_DATE,
    toDate: EMPTY_DATE,
    paymentDeadline: EMPTY_DATE,
    count: 0,
  });
  const wasOpenRef = useRef(false);

  const sendOtp = useMutation({
    mutationFn: sendInvoiceOtp,
    onSuccess: () => {
      setCode("");
      setSeconds(OTP_SECONDS);
      setIsSent(true);
    },
  });

  const invalidateLists = () => {
    queryClient.invalidateQueries({ queryKey: ["industry", "invoice-groups"] });
    queryClient.invalidateQueries({ queryKey: ["industry", "invoice-group-invoices"] });
    queryClient.invalidateQueries({ queryKey: ["industry", "invoices"] });
  };

  const generate = useMutation({
    mutationFn: generateInvoices,
    onSuccess: () => {
      setSummary({
        periodNumber: Number(period),
        invoiceDate: jalaliOrDash(`${invoiceDate}T00:00:00`),
        fromDate: EMPTY_DATE,
        toDate: EMPTY_DATE,
        paymentDeadline: jalaliOrDash(`${paymentDeadline}T00:00:00`),
        count: 0,
      });
      // Drop the state of an earlier run, so it is not shown as the result of this one.
      queryClient.removeQueries({ queryKey: ["industry", "invoice-bulk-state"] });
      setPhase("generating");
    },
  });

  const bulkState = useQuery({
    queryKey: ["industry", "invoice-bulk-state", invoiceType],
    queryFn: () => fetchBulkState(Number(invoiceType) as 1 | 2),
    enabled: isOpen && phase === "generating",
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === "done" ? false : 1200),
  });

  useEffect(() => {
    if (phase !== "generating") return;
    const state = bulkState.data;
    if (bulkState.isError) {
      const error = bulkState.error;
      if (error instanceof ApiError && error.status === 404) {
        setPhase("done");
        invalidateLists();
      } else {
        toast.danger("دریافت وضعیت صدور فاکتور انجام نشد");
        setPhase("form");
      }
      return;
    }
    if (!state) return;
    if (state.status === "failed") {
      toast.danger("صدور فاکتور ناموفق بود");
      setPhase("form");
      return;
    }
    if (state.status === "done") {
      setSummary((prev) => ({
        periodNumber: state.periodNumber || prev.periodNumber,
        invoiceDate: state.invoiceDate !== EMPTY_DATE ? state.invoiceDate : prev.invoiceDate,
        fromDate: state.fromDate,
        toDate: state.toDate,
        paymentDeadline:
          state.paymentDeadline !== EMPTY_DATE ? state.paymentDeadline : prev.paymentDeadline,
        count: state.count || state.total || prev.count,
      }));
      setPhase("done");
      invalidateLists();
    }
  }, [phase, bulkState.data, bulkState.isError, bulkState.error]);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const now = today(getLocalTimeZone());
      setInvoiceType(defaultInvoiceType);
      setInvoiceDate(now.toString());
      setPaymentDeadline(now.add({ days: 30 }).toString());
      setPeriod("");
      setCode("");
      setIsSent(false);
      setSeconds(0);
      setTouchedPeriod(false);
      setPhase("form");
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, defaultInvoiceType]);

  useEffect(() => {
    if (!isOpen || !isSent || seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [isOpen, seconds]);

  const bulkPercent =
    phase === "done"
      ? 100
      : bulkState.data && bulkState.data.total > 0
        ? Math.max(5, Math.min(95, Math.round((bulkState.data.done / bulkState.data.total) * 100)))
        : 50;

  const periodError = touchedPeriod && period.trim() === "" ? "دوره را وارد کنید" : null;
  const canResend = seconds <= 0 && !sendOtp.isPending;
  const canSubmit =
    isSent && code.length === 6 && invoiceDate !== "" && paymentDeadline !== "" && !generate.isPending;

  const submit = () => {
    if (!canSubmit) return;
    if (period.trim() === "") {
      setTouchedPeriod(true);
      return;
    }
    generate.mutate({
      invoiceType: Number(invoiceType) as 1 | 2,
      otpCode: code,
      invoiceDate: new Date(`${invoiceDate}T00:00:00`).getTime(),
      paymentDeadline: new Date(`${paymentDeadline}T00:00:00`).getTime(),
      periodNumber: Number(period),
    });
  };

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      variant="blur"
      onOpenChange={(open) => {
        if (!open && !generate.isPending) onOpenChange(false);
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="صدور فاکتور"
          className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[420px] overflow-y-auto rounded-[24px] bg-white px-7 py-5 pb-6 min-[640px]:w-[calc(100vw-2rem)]"
          dir="rtl"
        >
          {phase === "form" && <Modal.CloseTrigger className="start-auto end-5 top-5" />}
          <Modal.Body className="flex flex-col gap-4 p-0 pt-1">
            <span className="flex items-center gap-2 text-start text-sm leading-none font-bold text-[#636363]">
              <span className="size-2 shrink-0 rounded-full bg-[#636363]" />
              صدور فاکتور
            </span>

            {phase === "form" ? (
              <>
            <div className="mt-2 flex items-center gap-3">
              {invoiceTypes.map((item) => {
                const isActive = invoiceType === item.value;
                return (
                  <Button
                    key={item.value}
                    className={
                      isActive
                        ? "h-10 flex-1 rounded-[12px] border-2 border-(--dash-action) bg-white pr-3! text-sm font-medium text-(--dash-ink)"
                        : "h-10 flex-1 rounded-[12px] border border-(--dash-border) bg-white pr-3! text-sm font-medium text-(--dash-ink)"
                    }
                    type="button"
                    onPress={() => setInvoiceType(item.value)}
                  >
                    <span className="flex w-full items-center justify-start gap-1.5">
                      {isActive ? (
                        <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-(--dash-action)">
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

            <PersianDateField
              className="h-9 px-[15px]!"
              label="تاریخ صدور فاکتورها"
              value={invoiceDate}
              onChange={setInvoiceDate}
            />
            <PersianDateField
              className="h-9 px-[15px]!"
              label="مهلت پرداخت"
              value={paymentDeadline}
              onChange={setPaymentDeadline}
            />
            <div className="mx-[2px]">
            <FormTextField
              className="h-9! px-[15px]!"
              error={periodError}
              inputMode="numeric"
              label="دوره"
              name="period"
              placeholder="2"
              value={period}
              onBlur={() => setTouchedPeriod(true)}
              onChange={(value) => setPeriod(sanitizeDigitsInput(value))}
            />
            </div>

            <div className="flex flex-col gap-2">
              <span className="mb-4 text-start text-sm text-[#71717A]">
                {isSent ? "کد ارسال شده را وارد کنید" : "جهت دریافت کد تایید، دکمه ارسال را بزنید."}
              </span>
              <div dir="ltr">
                <InputOTP
                  aria-label="کد ارسال شده"
                  isDisabled={!isSent}
                  maxLength={6}
                  name="code"
                  pattern={REGEXP_ONLY_DIGITS}
                  value={code}
                  onChange={(value) => setCode(sanitizeDigitsInput(value))}
                >
                  <InputOTP.Group className="w-full! justify-between gap-0!">
                    {[0, 1, 2, 3, 4, 5].map((index) => (
                      <InputOTP.Slot
                        key={index}
                        className={`h-10! w-[38px]! flex-none! rounded-[12px]! border-0! bg-[#EBEBEC]! text-lg! font-bold! text-(--dash-ink)! [&>div]:flex! [&>div]:h-full! [&>div]:items-center! [&>div]:justify-center! [&>div]:leading-none! [box-shadow:0_0_1px_0_rgba(0,0,0,0.06),0_1px_2px_0_rgba(0,0,0,0.06),0_2px_4px_0_rgba(0,0,0,0.06),inset_0_1px_1px_0_#FFFFFF1A]! data-[filled=true]:bg-white! data-[active=true]:bg-white!${index === 3 ? " ml-3!" : ""}${index === 5 || index === 0 ? " mx-[2px]!" : ""}`}
                        index={index}
                      />
                    ))}
                  </InputOTP.Group>
                </InputOTP>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Button
                aria-label={canResend ? "ارسال کد تایید" : "ارسال مجدد کد"}
                className="flex w-[140px]  items-center justify-center gap-2 rounded-full bg-(--dash-action) px-4 text-sm font-medium whitespace-nowrap text-white disabled:cursor-not-allowed disabled:opacity-60"
                isDisabled={sendOtp.isPending || generate.isPending || (isSent && seconds > 0)}
                type="button"
                onPress={() => sendOtp.mutate()}
              >
                {sendOtp.isPending ? (
                  <Spinner color="current" size="sm" />
                ) : isSent && seconds > 0 ? (
                  <>
                    <RefreshIcon />
                    <span className="mt-1.5 text-[20px] leading-none tabular-nums" dir="ltr">
                      {clockLabel(seconds)}
                    </span>
                  </>
                ) : (
                  "ارسال کد تایید"
                )}
              </Button>
              <Button
                className="flex-1 rounded-full bg-(--dash-action) px-6 text-sm font-medium whitespace-nowrap text-white disabled:cursor-not-allowed disabled:bg-[#EBEBEC] disabled:text-(--dash-muted)"
                isDisabled={!canSubmit}
                type="button"
                onPress={submit}
              >
                {generate.isPending ? "در حال صدور..." : "صدور فاکتور"}
              </Button>
            </div>
              </>
            ) : (
              <>
                <div className="mx-auto mt-14 flex w-[256px] max-w-full flex-col items-start gap-2">
                  <span className="text-start text-sm font-medium text-[#18181B]">
                    {phase === "done" ? "تکمیل شده" : "در حال صدور..."}
                  </span>
                  <ProgressBar
                    aria-label="در حال صدور فاکتور"
                    className="w-full"
                    color="accent"
                    value={bulkPercent}
                  >
                    <ProgressBar.Track className="h-[7px]! rounded-full! bg-[#EBEBEC]!">
                      <ProgressBar.Fill className="right-auto! left-1/2! -translate-x-1/2! rounded-full! bg-(--dash-action)!">
                        <span className="sr-only">{bulkPercent}%</span>
                      </ProgressBar.Fill>
                    </ProgressBar.Track>
                  </ProgressBar>
                </div>

                <div className="mx-auto mt-12 grid w-full max-w-[280px] grid-cols-2 gap-x-6 gap-y-6">
                  <SummaryField label="دوره">
                    {phase === "done" ? (
                      <span className="flex h-7 items-center text-sm text-(--dash-ink)">
                        {summary.periodNumber}
                      </span>
                    ) : (
                      <span className="h-7 w-[104px] rounded-[10px] bg-[#F4F4F5]" />
                    )}
                  </SummaryField>
                  <SummaryField label="تاریخ صدور">
                    <SummaryDate isReady={phase === "done"} value={summary.invoiceDate} />
                  </SummaryField>
                  <SummaryField label="صدور از">
                    <SummaryDate isReady={phase === "done"} value={summary.fromDate} />
                  </SummaryField>
                  <SummaryField label="صدور تا">
                    <SummaryDate isReady={phase === "done"} value={summary.toDate} />
                  </SummaryField>
                  <SummaryField label="مهلت پرداخت">
                    <SummaryDate isReady={phase === "done"} value={summary.paymentDeadline} />
                  </SummaryField>
                  <SummaryField label="تعداد">
                    {phase === "done" ? (
                      <span className="flex h-7 items-center text-sm text-(--dash-ink)">
                        {summary.count}
                      </span>
                    ) : (
                      <span className="h-7 w-[104px] rounded-[10px] bg-[#F4F4F5]" />
                    )}
                  </SummaryField>
                </div>

                <Button
                  className="mx-auto mt-12 h-9 w-[256px] max-w-full rounded-full bg-(--dash-action) px-6 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#EBEBEC] disabled:text-(--dash-muted)"
                  isDisabled={phase !== "done"}
                  type="button"
                  onPress={() => onOpenChange(false)}
                >
                  بستن
                </Button>
              </>
            )}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
