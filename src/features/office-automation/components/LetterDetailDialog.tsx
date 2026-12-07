
import { Modal } from "@heroui/react";
import { CloseIcon } from "@solar-icons/react/linear/close";
import { PaperclipIcon } from "@solar-icons/react/linear/paperclip";
import {
  useState,
  type ComponentType,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { DateTimeBadges, splitDateTime } from "@/shared/components/DateTimeBadges";
import type { OfficeLetter } from "../data";
import { FileChip, type FileItem } from "./FileChip";
import { LetterFileDropzone } from "./LetterFileDropzone";

/* ---------------------------------- Types ---------------------------------- */

type IconType = ComponentType<{ className?: string }>;

export type LetterData = OfficeLetter & { pages?: string[]; company?: string };

export type OperationPayload = {
  action: string;
  note: string;
  files: File[];
};

/* ------------------------------- SVG Icons ------------------------------- */

function SvgIcon({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

const ArrowRightIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <path d="m9 6 6 6-6 6" />
  </SvgIcon>
);

const ArrowLeftIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <path d="m15 6-6 6 6 6" />
  </SvgIcon>
);

const DownloadIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M12 4v11m0 0 4-4m-4 4-4-4M5 20h14" />
  </SvgIcon>
);

const PaperPlaneIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M21 3 3 9.5l7.5 4 4 7.5L21 3Z" />
    <path d="M21 3 10.5 13.5" />
  </SvgIcon>
);

const RefreshIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M20 12a8 8 0 1 1-2.5-5.8" />
    <path d="M20 4v4.5h-4.5" />
  </SvgIcon>
);

const ChatCheckIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M12 21a9 9 0 1 0-8-4.9L3 21l4.2-1A9 9 0 0 0 12 21Z" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </SvgIcon>
);

const SwapIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M4 8h15m0 0-3.5-3.5M19 8l-3.5 3.5" />
    <path d="M20 16H5m0 0 3.5-3.5M5 16l3.5 3.5" />
  </SvgIcon>
);

const ArchiveIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <rect height="5" rx="1.5" width="18" x="3" y="4" />
    <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4" />
  </SvgIcon>
);

const CloseCircleIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 9 6 6m0-6-6 6" />
  </SvgIcon>
);

const DocumentCancelIcon: IconType = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M14 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7l-4-4Z" />
    <path d="m10 11 4 4m0-4-4 4" />
  </SvgIcon>
);

/* -------------------------------- Constants -------------------------------- */

const FILE_XLSX: FileItem = { name: "13980019212.xlsx", size: "32Kb", ext: "xlsx" };
const FILE_DOCX: FileItem = { name: "13980019212.docx", size: "32Kb", ext: "docx" };
const FILE_PDF: FileItem = { name: "12132423422.pdf", size: "32Kb", ext: "pdf" };
const FILE_PDF_SHORT: FileItem = { name: "1212.pdf", size: "32Kb", ext: "pdf" };
const FILE_PNG: FileItem = { name: "photo1398000319212.png", size: "320Kb", ext: "png" };
const FILE_JPG: FileItem = { name: "photo1398000319212.jpg", size: "340Kb", ext: "jpg" };

const DEMO_NOTE =
  "داخل شهرک حریق صورت گرفته و هیچ گوهی نمیتونیم بخورید. ریدید با این مدیریت. بعدشم صد بار گفتم دوتا کپسول بگیرید. اصلا من استعفا میدم دهنتون سرویس بشه.";

const DEMO_PAGES = [
  "سلام و احترام؛\nپیرو گزارشات واصله مبنی بر وقوع حریق در محدوده غربی شهرک صنعتی و نیاز مبرم به تجهیزات اطفاء حریق، خواهشمند است دستور فرمایید در اسرع وقت نسبت به بررسی میدانی، تأمین کپسول‌های آتش‌نشانی استاندارد و ارائه گزارش نهایی به مدیریت ایمنی و بهداشت اقدام لازم به عمل آید.\nتسریع در روند پیگیری موجب امتنان است.",
  "صفحه دوم نامه:\nهمچنین لازم به ذکر است که طبق مصوبات جلسه قبلی هیئت مدیره، کلیه واحدهای مستقر موظف به ارتقای سیستم‌های هشدار اولیه و انجام مانورهای دوره‌ای می‌باشند.",
  "صفحه سوم نامه:\nامید است با همکاری کلیه واحدها، موارد فوق در اسرع وقت پیگیری و نتیجه به این دفتر اعلام شود.",
];

const ACTIONS: { id: string; label: string; className: string; Icon: IconType }[] = [
  { id: "refer", label: "ارجاع به", className: "bg-[#1D7BF2]", Icon: PaperPlaneIcon },
  { id: "archive", label: "آرشیو", className: "bg-[#2FA45E]", Icon: ArchiveIcon },
  { id: "restore", label: "بازگردانی", className: "bg-[#F58220]", Icon: RefreshIcon },
  { id: "cancel", label: "لغو", className: "bg-[#E5484D]", Icon: CloseCircleIcon },
  { id: "request-cancel", label: "درخواست لغو", className: "bg-[#F0525A]", Icon: DocumentCancelIcon },
];

/**
 * استایل «field» فیگما (بدون بوردر): فقط سایه‌ی shadow-field
 * ۰/۰/۱ با ۶٪ ، ۰/۱/۲ با ۶٪ ، ۰/۲/۴ با ۴٪
 * برای یادداشت‌ها، textarea و باکس افزودن فایل
 */
const INNER_BOX =
  "rounded-xl bg-white shadow-[0_0_1px_0_rgba(0,0,0,0.06),0_1px_2px_0_rgba(0,0,0,0.06),0_2px_4px_0_rgba(0,0,0,0.04)]";

/* ------------------------------ Small helpers ------------------------------ */

function keepTypingLocal(event: ReactKeyboardEvent<HTMLElement>) {
  if (event.key !== "Escape") event.stopPropagation();
}

const toFa = (n: number) => n.toLocaleString("fa-IR");

type ChipTone = "orange" | "green" | "pink" | "gray" | "yellow";

const CHIP_STYLES: Record<ChipTone, string> = {
  orange: "border border-[#F6A04D] bg-[#FFF8F0] text-[#F08A1C]",
  green: "border border-[#5CCB8A] bg-[#F0FBF4] text-[#2FA45E]",
  pink: "border border-[#E3A0F0] bg-[#FCF3FE] text-[#B84FD1]",
  yellow: "border border-[#F2C14E] bg-[#FFF9E3] text-[#D9A21B]",
  gray: "bg-[#EDEDED] text-[#8A8A8A]",
};

function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center justify-center rounded-full px-2.5 text-[11px] font-medium whitespace-nowrap",
        CHIP_STYLES[tone],
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------- Layout pieces ------------------------------- */

function Divider({ strong = false }: { strong?: boolean }) {
  return <div className={cn("h-px", strong ? "bg-[#D4D4D4]" : "bg-[#E3E3E3]")} />;
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="size-2 shrink-0 rounded-full bg-[#BDBDBD]" />
      <span className="text-sm font-medium text-[#222222]">{children}</span>
    </div>
  );
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-[#8A8A8A]">{label}</span>
      {children}
    </div>
  );
}

/* ---------------------------------- Files ---------------------------------- */

function AttachmentsTitle({ variant }: { variant: "summary" | "card" }) {
  return (
    <span className="flex items-center gap-2 text-base font-medium text-[#222222]">
      {variant === "card" ? (
        <span className="flex size-4 items-center justify-center rounded-full bg-[#222222] text-white">
          <PaperclipIcon className="size-2.5" />
        </span>
      ) : (
        <span className="flex size-6 items-center justify-center rounded-full border border-black/15">
          <PaperclipIcon className="size-3.5" />
        </span>
      )}
      پیوست‌ها
    </span>
  );
}

/* --------------------------------- Timeline --------------------------------- */

function TimelineItem({
  color,
  icon: Icon,
  last = false,
  children,
}: {
  color: string;
  icon: IconType;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <div className="flex w-7 shrink-0 flex-col items-center">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full text-white",
            color,
          )}
        >
          <Icon className="size-4" />
        </span>
        {!last && <span className="my-2 w-[3px] flex-1 rounded-full bg-[#E2E2E2]" />}
      </div>

      <div className={cn("flex min-w-0 flex-1 flex-col gap-3", !last && "pb-6 md:pb-10")}>{children}</div>
    </li>
  );
}

function NoteBox({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("px-3.5 py-2.5 text-sm leading-5 text-[#666666]", INNER_BOX, className)}>
      {children}
    </p>
  );
}

function StatusLine({ status, by }: { status: ReactNode; by: string }) {
  return (
    <div className="flex min-h-10 flex-wrap items-start ">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 py-1 text-sm text-[#8F8F8F]">
        <span>تغییر وضعیت به</span>
        {status}
        <span>توسط</span>
        <span className="font-medium text-[#222222]">{by}</span>
        <DateTimeBadges date="1405/08/17" time="13:51" />
      </div>
    </div>
  );
}

function Party({ title, name, dot = false }: { title: string; name?: string; dot?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      {dot && <span className="size-2 shrink-0 rounded-full bg-[#BDBDBD]" />}
      <span className="text-sm font-medium text-[#222222]">{title}</span>
      {name && <span className="text-sm text-[#9A9A9A]">{name}</span>}
    </span>
  );
}

/** کارت سفید: هدر | خط | یادداشت (۴۵٪) + خط عمودی + پیوست‌ها (بقیه فضا) */
function ReferralCard({
  header,
  note,
  files,
}: {
  header: ReactNode;
  note: string;
  files: FileItem[];
}) {
  return (
    <div className="flex flex-col gap-4 rounded-[20px] border border-black/[0.04] bg-white p-3.5 md:p-4">
      <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-2">
        {header}

        <span className="ms-auto flex flex-wrap items-center gap-2">
          <Chip tone="yellow">اولویت عادی</Chip>
          <DateTimeBadges date="1405/08/17" time="13:51" />
        </span>
      </div>

      <Divider />

      <div className="flex flex-col gap-4 md:flex-row md:items-stretch">
        {/* راست: یادداشت — ۴۵٪ عرض */}
        <NoteBox className="min-w-0 md:w-[45%] md:flex-none">{note}</NoteBox>

        <span aria-hidden className="hidden w-px shrink-0 bg-[#E3E3E3] md:block" />

        {/* چپ: پیوست‌ها — بقیه فضا */}
        <div className="flex min-w-0 flex-col gap-3 md:flex-1">
          <AttachmentsTitle variant="card" />
          <div className="flex flex-wrap gap-2" dir="ltr">
            {files.map((file) => (
              <FileChip key={file.name} file={file} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Letter body ------------------------------- */

function LetterBodyViewer({ pages }: { pages: string[] }) {
  const [page, setPage] = useState(0);

  const navButton =
    "flex cursor-pointer items-center gap-1 font-medium text-[#222222] disabled:cursor-default disabled:font-normal disabled:text-[#B5B5B5]";

  return (
    <>
      <p className="rounded-[20px] bg-white p-5 text-justify text-xs leading-[2] whitespace-pre-line text-[#222222]">
        {pages[page]}
      </p>

      <div className="flex items-center justify-between px-1 text-xs text-[#8A8A8A]">
        <span>
          صفحه {toFa(page + 1)} از {toFa(pages.length)}
        </span>

        {pages.length > 1 && (
          <div className="flex items-center gap-3">
            <button
              className={navButton}
              disabled={page === pages.length - 1}
              type="button"
              onClick={() => setPage((p) => p + 1)}
            >
              <ArrowRightIcon className="size-3.5" />
              بعدی
            </button>

            <span aria-hidden className="flex items-center gap-1">
              {pages.map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "size-1.5 rounded-full",
                    i === page ? "bg-[#222222]" : "bg-[#C8C8C8]",
                  )}
                />
              ))}
            </span>

            <button
              className={navButton}
              disabled={page === 0}
              type="button"
              onClick={() => setPage((p) => p - 1)}
            >
              قبلی
              <ArrowLeftIcon className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/* ----------------------------- Send to company ----------------------------- */

function SendToCompanyButton({ company, onClick }: { company: string; onClick?: () => void }) {
  return (
  <div className="flex max-w-full min-w-0 self-end">
      <button
          className="flex h-[40px] w-fit max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-full sm:gap-3 bg-[#0A84FF] ps-1 pe-4 text-white transition-opacity hover:opacity-90 active:opacity-80"
          type="button"
          onClick={onClick}
        >
          
          <span className="mr-1 flex w-[28px] h-[28px] shrink-0 items-center justify-center rounded-full bg-white text-[#0A84FF]">
            <PaperPlaneIcon className="size-4" />
          </span>

          <span className="text-xs font-semibold whitespace-nowrap">ارسال به شرکت پیوست شده</span>

          <span aria-hidden className="hidden h-3 w-px shrink-0 bg-white/50 sm:block" />

          <span className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
            <span className="hidden text-xs font-normal text-white/70 sm:inline">نام شرکت</span>
            <span className="truncate text-xs font-bold" dir="ltr">
              {company}
            </span>
          </span>
        </button>
  </div>

  );
}

/* --------------------------------- Operations --------------------------------- */

function ActionButtons({ onRun }: { onRun: (action: string) => void }) {
  return (
    <div className="flex flex-wrap justify-start gap-3 px-4" dir="ltr">
      {ACTIONS.map(({ id, label, className, Icon }) => (
        <button
          key={id}
          className={cn(
            "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-medium text-white transition-opacity hover:opacity-90 active:opacity-80",
            className,
          )}
          type="button"
          onClick={() => onRun(id)}
        >
          {label}
          <Icon className="size-3.5" />
        </button>
      ))}
    </div>
  );
}

function OperationsPanel({ onAction }: { onAction?: (payload: OperationPayload) => void }) {
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  const runAction = (action: string) => {
    onAction?.({ action, note: note.trim(), files });
    setNote("");
    setFiles([]);
  };

  return (
    <>
      <div className="flex flex-col gap-3 rounded-[24px] bg-[#EDEDED] p-4 mt-4">
        <SectionTitle>عملیات</SectionTitle>
        <Divider strong />

        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          {/* یادداشت */}
          <textarea
            aria-label="یادداشت عملیات"
            className={cn(
              "min-h-[102px] resize-none px-3.5 py-2.5 text-xs leading-5 text-[#222222] outline-none select-text placeholder:text-[#8A8A8A] focus:ring-2 focus:ring-[#1D7BF2]/30",
              INNER_BOX,
            )}
            placeholder="یادداشت عملیات را وارد کنید..."
            value={note}
            onChange={(event) => setNote(event.target.value)}
            onKeyDown={keepTypingLocal}
            onKeyUp={keepTypingLocal}
          />

          {/* افزودن فایل */}
          <LetterFileDropzone files={files} onChange={setFiles} />
        </div>

      </div>

      <ActionButtons onRun={runAction} />
    </>
  );
}

/* ------------------------------- Dialog content ------------------------------- */

function LetterDetailContent({
  letter,
  onDownload,
  onSendToCompany,
  onAction,
}: {
  letter: LetterData;
  onDownload?: (letter: LetterData) => void;
  onSendToCompany?: (letter: LetterData) => void;
  onAction?: (letter: LetterData, payload: OperationPayload) => void;
}) {
  const pages = letter.pages?.length
    ? letter.pages
    : [letter.body ?? "", ...DEMO_PAGES.slice(1)];

  return (
    <>
      <div className="flex flex-col gap-5 rounded-[24px] bg-[#EEEEEE] p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-6 gap-y-4 rounded-[20px] bg-white p-5 md:grid-cols-5">
          <div className="col-span-2 flex items-start md:col-span-3">
            <div className="flex items-center gap-2">
                  <span className="size-2 shrink-0 rounded-full bg-[#BDBDBD]" />
                  <h3 className="text-lg font-medium text-[#222222] md:text-2xl">
                    {letter.title || "درخواست تجهیزات ایمنی و کپسول‌های آتش‌نشانی"}
                  </h3>
              </div>
          </div>

          <DetailField label="وضعیت">
            <span>
              <Chip tone="orange">در حال انجام</Chip>
            </span>
          </DetailField>
          <DetailField label="ارسال از">
            <span className="text-sm text-[#222222] md:text-base">{letter.sender || "واحد بهداشت و ایمنی"}</span>
          </DetailField>

          <DetailField label="شماره نامه">
            <span className="text-right text-sm text-[#222222] md:text-base" dir="ltr">
              {letter.number || "1402/11/08-1124"}
            </span>
          </DetailField>
          <DetailField label="تاریخ">
            <span className="text-right text-sm text-[#222222] md:text-base" dir="ltr">
                {splitDateTime(letter.date || "1405/08/17 - 13:51").date}
            </span>
          </DetailField>
          <DetailField label="اولویت">
            <span>
              <Chip tone="yellow">اولویت عادی</Chip>
            </span>
          </DetailField>
          <DetailField label="طبقه بندی">
            <span>
              <Chip tone="gray">داخلی شهرک</Chip>
            </span>
          </DetailField>
          <DetailField label="ارسال به">
            <span className="text-sm text-[#222222] md:text-base">{letter.receiver || "مدیریت مالی"}</span>
          </DetailField>
        </div>

        {/* محتوای نامه */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>محتوای نامه</SectionTitle>
            <button
              className="inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-full bg-[#1D7BF2] px-3 text-[11px] text-white transition-opacity hover:opacity-90"
              type="button"
              onClick={() => onDownload?.(letter)}
            >
              <DownloadIcon className="size-3" />
              دانلود فایل
            </button>
          </div>

          <LetterBodyViewer pages={pages} />
        </div>

        {/* پیوست‌های نامه */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <AttachmentsTitle variant="summary" />
          <div className="flex min-w-0 flex-wrap gap-2" dir="ltr">
            <FileChip file={FILE_XLSX} variant="summary" />
            <FileChip file={FILE_DOCX} variant="summary" />
            <FileChip file={FILE_PDF} variant="summary" />
            <FileChip file={FILE_PNG} variant="summary" />
            <FileChip file={FILE_JPG} variant="summary" />
          </div>
        </div>
      </div>

      {/* ═════════ سابقه مکاتبات (استاتیک) ═════════ */}
      <ol aria-label="سابقه مکاتبات" className="flex min-w-0 flex-col px-1">
        {/* ۱) تغییر وضعیت: در حال انجام */}
        <TimelineItem color="bg-[#F5821F]" icon={RefreshIcon}>
          <StatusLine by="محمد حسین محمدی" status={<Chip tone="orange">در حال انجام</Chip>} />
        </TimelineItem>

        {/* ۲) به مدیر ایمنی — اصغر پورنژاد */}
        <TimelineItem color="bg-[#4BA3F7]" icon={PaperPlaneIcon}>
          <ReferralCard
            files={[FILE_JPG, FILE_PNG]}
            header={<Party dot name="اصغر پورنژاد" title="به مدیر ایمنی" />}
            note={DEMO_NOTE}
          />
        </TimelineItem>

        {/* ۳) از مدیر ایمنی — داخلی شهرک */}
        <TimelineItem color="bg-[#7ADBC8]" icon={PaperPlaneIcon}>
          <ReferralCard
            files={[FILE_PNG, FILE_PDF_SHORT]}
            header={
              <>
                <Party dot title="از مدیر ایمنی" />
                <Chip tone="gray">داخلی شهرک</Chip>
              </>
            }
            note="ببخشید آقای مدیر غلط کردم، لطفا استعفا نده سریع خاموشش میکنم با تف"
          />
        </TimelineItem>

        <TimelineItem color="bg-[#22B573]" icon={ChatCheckIcon}>
          <StatusLine by="محمد حسین محمدی" status={<Chip tone="green">آرشیو شده</Chip>} />
          <NoteBox>
            اینجا رو گذاشتم الان مثلا یه کامنت برای یه عملیات هستش، متنم نمیومد چرت و پرت بنویسم برا
            همین پرت و چرت نوشتم.
          </NoteBox>
        </TimelineItem>

        <TimelineItem color="bg-[#F5821F]" icon={RefreshIcon}>
          <StatusLine by="محمد حسین محمدی" status={<Chip tone="orange">در حال انجام</Chip>} />
        </TimelineItem>

        <TimelineItem color="bg-[#4BA3F7]" icon={PaperPlaneIcon}>
          <ReferralCard
            files={[FILE_JPG, FILE_PNG]}
            header={
              <>
                <Party dot title="به مدیر ایمنی" />
                <Chip tone="gray">داخلی شهرک</Chip>
                <Chip tone="pink">در انتظار پذیرش بخش ایمنی</Chip>
              </>
            }
            note={DEMO_NOTE}
          />
        </TimelineItem>

        <TimelineItem last color="bg-[#F2B173]" icon={SwapIcon}>
          <ReferralCard
            files={[FILE_JPG, FILE_PNG]}
            header={
              <>
                <Party dot name="اصغر پورنژاد" title="از مدیر ایمنی" />
                <span aria-hidden className="h-px w-8 bg-black/10" />
                <Party name="رضا حسین زاده" title="به مدیر مالی" />
              </>
            }
            note={DEMO_NOTE}
          />
        </TimelineItem>
      </ol>

      <SendToCompanyButton
        company={letter.company || "Tesla motors"}
        onClick={() => onSendToCompany?.(letter)}
      />

      <OperationsPanel onAction={(payload) => onAction?.(letter, payload)} />
    </>
  );
}

/* ----------------------------------- Dialog ----------------------------------- */

export function LetterDetailDialog({
  letter,
  onOpenChange,
  onDownload,
  onSendToCompany,
  onAction,
}: {
  letter: LetterData | null;
  onOpenChange: (isOpen: boolean) => void;
  onDownload?: (letter: LetterData) => void;
  onSendToCompany?: (letter: LetterData) => void;
  onAction?: (letter: LetterData, payload: OperationPayload) => void;
}) {
  // آخرین نامه را نگه می‌داریم تا هنگام انیمیشن بستن، محتوا ناگهان نپرد
  const [displayed, setDisplayed] = useState(letter);
  if (letter && letter !== displayed) setDisplayed(letter);

  return (
    <Modal.Backdrop
      isOpen={letter !== null}
      variant="blur"
      onOpenChange={(isOpen) => {
        if (!isOpen) onOpenChange(false);
      }}
    >
      <Modal.Container placement="center">
        <Modal.Dialog
          aria-label="جزئیات نامه"
          className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-[900px] overflow-y-auto rounded-[26px] bg-[#FAFAFA] p-5 min-[640px]:p-7"
          dir="rtl"
        >
          <Modal.Body className="flex min-w-0 flex-col gap-5 p-0 text-start">
            {/* The close button sits in the header row, so it never covers scrolled content. */}
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 pt-1 text-sm leading-none font-medium text-[#222222]">
                <span className="size-2 self-center rounded-full bg-[#222222]" />
                جزئیات نامه
              </span>
              <Modal.CloseTrigger
                aria-label="بستن"
                className="!static flex size-6 min-h-0 min-w-0 shrink-0 items-center justify-center rounded-full bg-[#E8E8E8] p-0 text-[#444444] hover:bg-[#DCDCDC]"
              >
                <CloseIcon className="size-3.5" />
              </Modal.CloseTrigger>
            </div>

            {displayed && (
              <LetterDetailContent
                key={displayed.id}
                letter={displayed}
                onAction={onAction}
                onDownload={onDownload}
                onSendToCompany={onSendToCompany}
              />
            )}
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

