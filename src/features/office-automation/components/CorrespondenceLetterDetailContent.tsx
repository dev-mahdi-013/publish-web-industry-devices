import { PaperclipIcon } from "@solar-icons/react/linear/paperclip";
import { PlaneIcon } from "@solar-icons/react/linear/plane";
import { InboxLineIcon } from "@solar-icons/react/linear/inbox-line";
import { ChatRoundCheckIcon } from "@solar-icons/react/linear/chat-round-check";
import { CloseSquareIcon } from "@solar-icons/react/linear/close-square";
import { HourglassLineIcon } from "@solar-icons/react/linear/hourglass-line";
import { DocumentIcon } from "@solar-icons/react/linear/document";
import { RefreshIcon } from "@solar-icons/react/linear/refresh";
import { TransferHorizontalIcon } from '@solar-icons/react/linear/transfer-horizontal'

import { UndoLeftIcon } from "@solar-icons/react/linear/undo-left";
import { useQueryClient } from "@tanstack/react-query";
import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { ApiError, getErrorMessage } from "@/lib/http";
import { Button, Modal, Spinner, TextArea, toast } from "@heroui/react";
import { cn } from "@/lib/cn";
import { DateTimeBadges, splitDateTime } from "@/shared/components/DateTimeBadges";
import {
  acceptLetterFlow,
  fetchLetterFileUrl,
  fetchLetterPrint,
  operationTargetOf,
  runLetterOperation,
  uploadLetterFile,
  type LetterOperation,
  type LetterUpload,
} from "../api/letters.api";
import { useActiveRole } from "../hooks/useOfficeLetters";
import { looksLikeHtml, sanitizeLetterHtml } from "../utils/letterHtml";
import { appRoleOf, type AppRole } from "@/shared/profile/roles";
import {
  getAllowedActions,
  hidesSendToCompany,
  type LetterActionId,
  type LetterRole,
  type LetterStatusKey,
  SECRETARIAT_DEPARTMENT_ID,
  toPartyType,
} from "../utils/letterPermissions";
import type { LetterPriority, LetterTimelineItem, LetterTimelineTone, OfficeLetter } from "../data";
import { letterStatusStyles } from "../data";
import { FileChip, getExt, toFileExt, type FileItem } from "./FileChip";
import { LetterTimelineClassificationChip, LetterTimelineStatusChip, PriorityChip } from "./LetterChip";
import { LetterFileDropzone } from "./LetterFileDropzone";
import { SendToDialog } from "./SendToDialog";
import { ReferralDialog } from "./ReferralDialog";
import { AcceptLetterButton } from "./AcceptLetterButton";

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
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

const ArrowRightIcon: IconType = ({ className }) => (
  <SvgIcon className={className}><path d="m9 6 6 6-6 6" /></SvgIcon>
);
const ArrowLeftIcon: IconType = ({ className }) => (
  <SvgIcon className={className}><path d="m15 6-6 6 6 6" /></SvgIcon>
);
const DownloadIcon: IconType = ({ className }) => (
  <SvgIcon className={className}><path d="M12 4v11m0 0 4-4m-4 4-4-4M5 20h14" /></SvgIcon>
);

/* -------------------------------- Constants -------------------------------- */

const ACTIONS: { id: LetterActionId; label: string; className: string; Icon: IconType; iconClassName?: string }[] = [
  // The names come from the automation doc: linkLetterToTarget، ابطال، درخواست ابطال، بایگانی،
  { id: "link", label: "اتصال به واحد صنعتی", className: "bg-[#0A84FF]", Icon: PlaneIcon },
  { id: "cancel", label: "لغو نامه", className: "bg-[#FA5252]", Icon: CloseSquareIcon, iconClassName: "size-4" },
  { id: "request-cancel", label: "درخواست ابطال", className: "bg-[#FA5252]", Icon: DocumentIcon },
  { id: "archive", label: "بایگانی", className: "bg-[#2FA45E]", Icon: InboxLineIcon },
  { id: "restore", label: "بازگردانی", className: "bg-[#FF8A34]", Icon: UndoLeftIcon },
  { id: "refer", label: "ارجاع به", className: "bg-[#0A84FF]", Icon: PlaneIcon },
  { id: "accept", label: "پذیرش نامه", className: "bg-[#2FA45E]", Icon: ChatRoundCheckIcon },
];

/** The action names the confirmation dialog uses in its question. */
const ACTION_LABELS: Record<string, string> = Object.fromEntries(
  ACTIONS.map(({ id, label }) => [id, label]),
);

const INNER_BOX =
  "rounded-xl bg-white shadow-[0_0_1px_0_rgba(0,0,0,0.06),0_1px_2px_0_rgba(0,0,0,0.06),0_2px_4px_0_rgba(0,0,0,0.04)]";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const NOTE_MAX_LENGTH = 400;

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
    <span className={cn("inline-flex h-6 items-center justify-center rounded-full px-2.5 text-[11px] font-medium whitespace-nowrap", CHIP_STYLES[tone])}>
      {children}
    </span>
  );
}

/* ------------------------------- Layout pieces ------------------------------- */

function Divider({ strong = false }: { strong?: boolean }) {
  return <div className={cn("h-0.5", strong ? "bg-[#D4D4D4]" : "bg-[#E3E3E3]")} />;
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="size-2 shrink-0 rounded-full bg-[#BDBDBD]" />
      <span className="text-sm font-medium text-[#222222]">{children}</span>
    </div>
  );
}

const DETAIL_CHIP_CLASS = "h-5 self-start px-2 py-0 text-[10px] leading-none";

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

function TimelineItem({ color, icon: Icon, iconClassName, last = false, children }: { color: string; icon: IconType; iconClassName?: string; last?: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <div className="flex w-7 shrink-0 flex-col items-center">
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-white", color)}>
          <Icon className={iconClassName ?? "size-4 bg-none"} />
        </span>
        {!last && <span className="my-2 w-[3px] flex-1 rounded-full bg-[#E2E2E2]" />}
      </div>
      <div className={cn("flex flex-1 flex-col gap-3", !last && "pb-6 md:pb-10")}>{children}</div>
    </li>
  );
}

function NoteBox({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("px-3.5 py-2.5 text-sm leading-5 text-[#666666]", INNER_BOX, className)}>{children}</p>;
}

function StatusLine({ status, by, date = "1405/08/17", time = "13:51" }: { status: ReactNode; by: string; date?: string; time?: string }) {
  return (
    <div className="flex min-h-10 flex-wrap items-start">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 py-1 text-sm text-[#8F8F8F]">
        <span>تغییر وضعیت به</span>
        {status}
        <span>توسط</span>
        <span className="font-medium text-[#222222]">{by}</span>
        <DateTimeBadges date={date} time={time} />
      </div>
    </div>
  );
}

function Party({ title, name, dot = false }: { title: string; name?: string; dot?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      {dot && <span className="size-2 shrink-0 rounded-full bg-[#BDBDBD]" />}
      <span className="text-sm font-medium text-[#222222]">{title}</span>
      {name && name !== "---" && <span className="text-sm text-[#9A9A9A]">{name}</span>}
    </span>
  );
}

function ReferralCard({ header, note, files, priority, date = "1405/08/17", time = "13:51", onDownloadFile, onPreviewFile, downloadingKey }: { header: ReactNode; note?: string; files: FileItem[]; priority?: ReactNode; date?: string; time?: string; onDownloadFile?: (file: FileItem) => void; onPreviewFile?: (file: FileItem) => void; downloadingKey?: string | null }) {
  return (
    <div className="flex flex-col gap-4 rounded-[20px] border border-black/[0.04] bg-white p-3.5 md:p-4">
      <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-2">
        {header}
        <span className="ms-auto flex flex-wrap items-center gap-2">
          {priority ?? <Chip tone="yellow">اولویت عادی</Chip>}
          <DateTimeBadges date={date} time={time} />
        </span>
      </div>
      {(note || files.length > 0) && <Divider />}
      {(note || files.length > 0) && (
        <div className="flex flex-col gap-4 md:flex-row md:items-stretch">
          {note && <NoteBox className={files.length > 0 ? "md:w-[45%] md:flex-none" : "md:w-full"}>{note}</NoteBox>}
          {note && files.length > 0 && <span aria-hidden className="hidden w-px shrink-0 bg-[#E3E3E3] md:block" />}
          {files.length > 0 && (
            <div className="flex flex-col gap-3 md:flex-1">
              <AttachmentsTitle variant="card" />
              <div className="flex flex-wrap gap-2" dir="ltr">
                {files.map((file) => (
                  <FileChip
                    key={`${file.name}-${file.size}`}
                    file={file}
                    isLoading={downloadingKey === `${file.name}-${file.size}-${file.flowId ?? ""}`}
                    onDownload={onDownloadFile ? () => onDownloadFile(file) : undefined}
                    onPreview={
                      onPreviewFile && (getExt(file.name) === "png" || getExt(file.name) === "jpg" || getExt(file.name) === "jpeg")
                        ? () => onPreviewFile(file)
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------- Timeline from the server ------------------------- */

const TIMELINE_STYLE: Record<LetterTimelineTone, { color: string; icon: IconType }> = {
  neutral: { color: "bg-[#BDBDBD]", icon: RefreshIcon },
  info: { color: "bg-[#4BA3F7]", icon: PlaneIcon },
  success: { color: "bg-[#22B573]", icon: ChatRoundCheckIcon },
  warning: { color: "bg-[#F5821F]", icon: RefreshIcon },
  accent: { color: "bg-[#F2B173]", icon: TransferHorizontalIcon },
};

const toFileItem = (file: { name: string; size: string; fileId?: string; apiFileId?: string }, flowId?: string): FileItem => ({
  name: file.name,
  size: file.size,
  ext: toFileExt(file.name),
  fileId: file.fileId,
  apiFileId: file.apiFileId,
  flowId,
});

const TYPE_LABELS: Record<string, string> = {
  town: "شهرک",
  townSelf: "شهرک",
  townBoss: "مدیرعامل شهرک صنعتی",
  townDepartment: "مدیر ایمنی", 
  user: "کاربر",
};

function LetterTimeline({ letter, onDownloadFile, onPreviewFile, downloadingKey }: { letter: LetterData; onDownloadFile?: (file: FileItem) => void; onPreviewFile?: (file: FileItem) => void; downloadingKey?: string | null }) {
  const { roleId } = useActiveRole();
  const steps: LetterTimelineItem[] = letter.timeline;

  if (steps.length === 0) {
    return <p className="mt-5 px-1 text-xs text-[#8A8A8A]">سابقه‌ای برای این نامه ثبت نشده است.</p>;
  }

  return (
    <ol aria-label="سابقه مکاتبات" className="mt-5 pl-0 pr-0 flex flex-col px-1 md:pl-30 md:pr-10">
      {steps.map((step, index) => {
        const baseStyle = TIMELINE_STYLE[step.tone];
        const last = index === steps.length - 1;

        const fromTypeLabel = step.from ? (TYPE_LABELS[step.from] || step.from) : null;
        const toTypeLabel = step.to ? (TYPE_LABELS[step.to] || step.to) : null;
        // Hide whichever side (from or to) carries a userRoleId that matches the selected role id.
        const hideFrom =
          step.fromUserRoleId != null && String(step.fromUserRoleId) === String(roleId);
        const hideTo = step.toUserRoleId != null && String(step.toUserRoleId) === String(roleId);
        const bothShown = !hideFrom && !hideTo && Boolean(step.to);
        const fromOnly = !hideFrom && hideTo;
        const color =
          step.status === "cancelled"
            ? "bg-[#FA5252]"
            : step.status === "submitted"
              ? "bg-[#22B573]"
              : fromOnly
              ? "bg-[#86DEDA]"
              : bothShown
                ? "bg-[#EBAD6E]"
                : baseStyle.color;
        const icon =
          step.status === "archived"
            ? InboxLineIcon
            : step.status === "cancelled"
              ? CloseSquareIcon
              : step.status === "waiting"
                ? HourglassLineIcon
                : bothShown
                  ? TransferHorizontalIcon
                  : baseStyle.icon;

        const fromType = step.fromType ?? null;
        const toType = step.toType ?? null;
        const toUserRoleId = step.toUserRoleId;
        const flowEndDate = step.endDate;
        const showAwaitingSafety =
          (fromType === "townDepartment" || toType === "townDepartment") &&
          (toUserRoleId == null || toUserRoleId === "") &&
          !(typeof flowEndDate === "number" && flowEndDate > 0);

        return (
                     <TimelineItem key={step.id} color={color} icon={icon} iconClassName={fromOnly ? "size-4 bg-none -rotate-180" : bothShown ? "size-5 bg-none" : "size-4 bg-none"} last={last}>
            {step.status && !step.to ? (
              <>
                <StatusLine by={step.actor || "---"} date={step.date} status={<span className="inline-flex items-center rounded-full border px-2.5 py-1 text-micro font-bold" style={{ backgroundColor: (color.match(/#[0-9A-Fa-f]+/)?.[0] ?? "") + "1A", borderColor: color.match(/#[0-9A-Fa-f]+/)?.[0], color: color.match(/#[0-9A-Fa-f]+/)?.[0] }}>{letterStatusStyles[step.status].label}</span>} time={step.time} />
                {step.note && <NoteBox>{step.note}</NoteBox>}
              </>
            ) : (
              <ReferralCard
                date={step.date}
                files={(step.attachments ?? []).map((file) => toFileItem(file, step.apiFlowId))}
                onDownloadFile={onDownloadFile}
                onPreviewFile={onPreviewFile}
                downloadingKey={downloadingKey}
                header={
                  <>
                    {!hideFrom && <Party dot title={fromTypeLabel ? `از ${fromTypeLabel}` : "از ---"} name={step.fromName} />}
                    {!hideFrom && !hideTo && step.to && <span aria-hidden className="h-px w-8 bg-black/10" />}
                    {!hideTo && step.to && <Party title={`به ${toTypeLabel || "---"}`} name={step.toName} />}
                    {showAwaitingSafety && <Chip tone="pink">در انتظار پذیرش بخش {step.toName || toTypeLabel || "ایمنی"}</Chip>}
                  </>
                }
                note={step.note}
                priority={<PriorityChip priority={step.priority ?? "normal"} />}
                time={step.time}
              />
            )}
          </TimelineItem>
        );
      })}
    </ol>
  );
}

/* ------------------------------- Letter body ------------------------------- */

/** The body styling of the letter views, applied to the tags the editor writes. */
const LETTER_BODY_CLASS =
  "rounded-[20px] bg-white p-5 text-justify text-base text-[#222222] " +
  "[&_h1]:my-2 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:my-2 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:my-2 [&_h3]:text-base [&_h3]:font-bold " +
  "[&_p]:my-1 [&_strong]:font-bold [&_b]:font-bold " +
  "[&_blockquote]:my-2 [&_blockquote]:border-r-4 [&_blockquote]:border-[#D0D5DD] [&_blockquote]:pr-3 [&_blockquote]:text-[#52525B] " +
  "[&_ul]:list-disc [&_ul]:pr-5 [&_ol]:list-decimal [&_ol]:pr-5 [&_li]:my-0.5";

function LetterBodyViewer({ pages, html }: { pages: string[]; html?: string }) {
  const [page, setPage] = useState(0);
  const navButton = "flex cursor-pointer items-center gap-1 font-medium text-[#222222] disabled:cursor-default disabled:font-normal disabled:text-[#B5B5B5]";
  // The body is read as markup only when it really holds markup; any other body
  // stays plain text, so tags never show in the letter.
  const source = html && looksLikeHtml(html) ? html : pages[page] ?? "";
  const markup = looksLikeHtml(source);

  return (
    <>
      {markup ? (
        <div className={LETTER_BODY_CLASS} dangerouslySetInnerHTML={{ __html: sanitizeLetterHtml(source) }} dir="rtl" />
      ) : (
        <p className={cn(LETTER_BODY_CLASS, "whitespace-pre-line")}>{source}</p>
      )}
      <div className="flex items-center justify-between px-1 text-xs text-[#8A8A8A]">
        <span>صفحه {toFa(page + 1)} از {toFa(pages.length)}</span>
        {pages.length > 1 && (
          <div className="flex items-center gap-3">
            <button className={navButton} disabled={page === pages.length - 1} type="button" onClick={() => setPage((p) => p + 1)}>
              <ArrowRightIcon className="size-3.5" /> بعدی
            </button>
            <span aria-hidden className="flex items-center gap-1">
              {pages.map((_, i) => <span key={i} className={cn("size-1.5 rounded-full", i === page ? "bg-[#222222]" : "bg-[#C8C8C8]")} />)}
            </span>
            <button className={navButton} disabled={page === 0} type="button" onClick={() => setPage((p) => p - 1)}>
              قبلی <ArrowLeftIcon className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/* ----------------------------- Send to company ----------------------------- */

function linkSendTargetCompany(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  // Direct string fields.
  for (const key of ["companyName", "name", "title", "target", "value", "label"]) {
    const candidate = record[key];
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  // Nested shapes: data.company.companyName, company.companyName, etc.
  const nestedSources = [record.data, record.company, record.target, record.value, record.label];
  for (const source of nestedSources) {
    const found = linkSendTargetCompany(source);
    if (found) return found;
  }
  // data.company nested.
  if (record.data && typeof record.data === "object") {
    const dataRecord = record.data as Record<string, unknown>;
    const company = dataRecord.company;
    if (company && typeof company === "object") {
      const companyRecord = company as Record<string, unknown>;
      for (const key of ["companyName", "name", "title"]) {
        const candidate = companyRecord[key];
        if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
      }
    }
  }
  return undefined;
}

function SendToCompanyButton({ company, onClick, disabled }: { company: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <div className="flex max-w-full">
      <button
        className="flex h-[40px] w-fit max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-full sm:gap-3 bg-[#0A84FF] ps-1 pe-4 text-white transition-opacity hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
        type="button"
        disabled={disabled}
        onClick={onClick}
      >
        <span className="mr-1 flex w-[28px] h-[28px] shrink-0 items-center justify-center rounded-full bg-white text-[#0A84FF]">
          <PlaneIcon className="size-4" />
        </span>
        <span className="text-xs font-semibold whitespace-nowrap">ارسال به شرکت پیوست شده</span>
        <span aria-hidden className="hidden h-3 w-px shrink-0 bg-white/50 sm:block" />
        <span className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
          <span className="hidden text-xs font-normal text-white/70 sm:inline">نام شرکت</span>
          <span className="truncate text-xs font-bold" dir="ltr">{company}</span>
        </span>
      </button>
    </div>
  );
}

/* --------------------------------- Operations --------------------------------- */

function ActionButtons({ actions, disabled, disabledActions, onRun }: { actions: LetterActionId[]; disabled?: boolean; disabledActions?: string[]; onRun: (action: string) => void }) {
  return (
    <div className=" flex flex-wrap items-center justify-start gap-2 px-1" dir="ltr">
      {ACTIONS.filter(({ id }) => actions.includes(id)).map(({ id, label, className, Icon, iconClassName }) => (
        <Button
          key={id}
          className={cn(
            "inline-flex cursor-pointer items-center justify-center text-xs font-medium text-white",
            className,
          )}
          isDisabled={disabled || (disabledActions?.includes(id) ?? false)}
          type="button"
          onPress={() => onRun(id)}
        >
          <span className="whitespace-nowrap">{label}</span>
          <Icon className={cn("shrink-0", iconClassName ?? "size-3.5")} />
        </Button>
      ))}
    </div>
  );
}

/** Roles whose «ارجاع» and «بازگردانی» call the operation directly and only toast the result. */
const DIRECT_REFER_RESTORE_ROLES: readonly AppRole[] = [
  "town-secretariat",
  "town-deputy",
  "companies-registerer",
  "financial-agent",
  "technical-manager",
  "technical-agent",
  "guard",
  "guard-agent",
  "safety-agent",
];
/** Department code of the town manager («مدیر شهرک صنعتی»), the target of that direct call. */
const TOWN_MANAGER_DEPARTMENT_ID = 0x15;

const OPERATION_BY_ACTION: Record<string, LetterOperation> = {
  link: "linkLetterToTarget",
  refer: "referral",
  archive: "archive",
  restore: "revive",
  cancel: "cancel",
  "request-cancel": "cancellationRequest",
};

const keepTypingLocal = (event: ReactKeyboardEvent<HTMLElement>) => {
  if (event.key !== "Escape") event.stopPropagation();
};

function OperationsPanel({ letter, onAction }: { letter: LetterData; onAction?: (payload: OperationPayload) => void; }) {
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const uploadsRef = useRef(new Map<File, LetterUpload>());
  const [pending, setPending] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { role } = useActiveRole();
  const queryClient = useQueryClient();

  const appRole = appRoleOf(role);
  const directReferRestore = DIRECT_REFER_RESTORE_ROLES.includes(appRole);
  const permissionRole: LetterRole | null =
    appRole === "town-boss" ? "townManager" :
    appRole === "town-secretariat" ? "townSecretariat" :
    appRole === "province-secretariat" ? "provinceSecretariat" :
    appRole === "province-boss" ? "provinceManager" :
    appRole === "ceo" || appRole === "secretary" ? "company" :
    ["safety-agent", "technical-manager", "companies-registerer", "financial-agent", "guard", "town-deputy", "technical-agent", "guard-agent"].includes(appRole)
      ? "townDepartment" : null;

  const DEPARTMENT_ID_BY_ROLE: Partial<Record<typeof appRole, number>> = {
    "safety-agent": 0x16,
    "technical-manager": 0x17,
    "companies-registerer": 0x18,
    "financial-agent": 0x19,
    guard: 0x20,
    "guard-agent": 0x20,
    "town-deputy": 0x23,
    "technical-agent": 0x24,
    "town-secretariat": 0x25,
  };
  const roleTypeId = role?.roleTypeId;
  const parsedDepartmentId = typeof roleTypeId === "string"
    ? (/^0x/i.test(roleTypeId) ? Number.parseInt(roleTypeId.slice(2), 16) : Number(roleTypeId))
    : Number.NaN;
  const departmentId = Number.isFinite(parsedDepartmentId)
    ? parsedDepartmentId
    : DEPARTMENT_ID_BY_ROLE[appRole] ?? null;

  const statusKey: LetterStatusKey | null =
    letter.status === "underReview" ? "inReview" :
    letter.status === "draft" ? null : letter.status;

  const allowedActions = getAllowedActions({
    role: permissionRole,
    status: statusKey,
    fromType: toPartyType(letter.fromParty),
    toType: toPartyType(letter.toParty),
    letterFlow: letter.letterFlow,
    departmentId,
    secretariatDepartmentId: SECRETARIAT_DEPARTMENT_ID,
    hasLinkedCompany: letter.hasLinkedCompany,
  });
  // «پذیرش نامه» lives on the reply button now, so it is not shown under the operations box.
  const visibleActions = allowedActions.filter((action) => action !== "accept");

  const reset = () => {
    setNote("");
    setFiles([]);
    uploadsRef.current = new Map();
    setPending(null);
    setIsSubmitting(false);
    setError("");
  };

  const run = async (action: string, recipient?: string, priorityOverride?: LetterPriority) => {
    const operation = OPERATION_BY_ACTION[action];
    if (!letter.apiId || (!operation && action !== "accept")) return;

    setError("");
    setIsSubmitting(true);
    try {
      if (action === "accept") {
        const activeFlow = letter.letterFlow?.find((step) =>
          step.endDate === 0 &&
          step.to?.type === "townDepartment" &&
          Number(step.to?.data?.department) === departmentId,
        );
        const flowId = activeFlow?._id ?? activeFlow?.id;
        if (!flowId) throw new Error("شناسه مرحله فعال نامه در پاسخ API وجود ندارد");
        await acceptLetterFlow(letter.apiId, flowId, role);
      } else {
        await runLetterOperation(
          letter.apiId,
          operation!,
          {
            comment: note,
            files,
            uploadedFiles: files
              .map((file) => uploadsRef.current.get(file))
              .filter((upload): upload is LetterUpload => upload !== undefined),
            priority: priorityOverride ?? letter.priority,
            to: recipient ? operationTargetOf(recipient) : undefined,
          },
          role,
        );
      }
      await queryClient.invalidateQueries({ queryKey: ["industry", "letter"] });
      await queryClient.invalidateQueries({ queryKey: ["industry", "letters"] });
      toast.success("عملیات با موفقیت انجام شد");
      reset();
    } catch (operationError) {
      const message = getErrorMessage(operationError, "انجام عملیات ممکن نشد");
      if (directReferRestore) toast.danger(message);
      else setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAction = (action: string) => {
    if (!letter.apiId) {
      onAction?.({ action, note: note.trim(), files });
      setNote("");
      setFiles([]);
      return;
    }
    if (action === "refer" || action === "restore") {
      setError("");
      // These roles refer/revive to the town manager directly, after a yes/no confirmation.
      if (directReferRestore) {
        setConfirmAction(action);
        return;
      }
      setPending(action);
      return;
    }
    // Ask yes/no before an action is applied.
    setError("");
    setConfirmAction(action);
  };

  return (
    <div className="mt-16 flex flex-col gap-3 pl-0 pr-0 px-1 md:pl-30 md:pr-10">
      {visibleActions.length > 0 && (
      <div className="flex flex-col gap-3 rounded-[20px] bg-[#EDEDED] p-4">
        <SectionTitle>عملیات</SectionTitle>
        <Divider strong />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {/* No focus ring, so the note box stays borderless. */}
          <div className="flex flex-col gap-1">
            <TextArea
              aria-label="یادداشت عملیات"
              dir="rtl"
              maxLength={NOTE_MAX_LENGTH}
              className={cn("h-[102px] w-full resize-none px-3.5 py-2.5 text-right text-sm leading-6 text-[#222222] outline-none select-text placeholder:text-[#8A8A8A]", INNER_BOX)}
              placeholder="یادداشت عملیات را وارد کنید..."
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, NOTE_MAX_LENGTH))}
              onKeyDown={keepTypingLocal}
              onKeyUp={keepTypingLocal}
            />
          </div>
          <LetterFileDropzone
            files={files}
            onChange={setFiles}
            uploader={(file, onProgress) => uploadLetterFile(file, role, onProgress)}
            onUploaded={(file, result) => uploadsRef.current.set(file, result as LetterUpload)}
            onRemoved={(file) => uploadsRef.current.delete(file)}
          />
        </div>
      </div>
      )}
      {visibleActions.length > 0 && (
        <ActionButtons actions={visibleActions} disabled={isSubmitting} onRun={handleAction} />
      )}
      {confirmAction && (
        <Modal.Backdrop
          isOpen
          variant="blur"
          onOpenChange={(open) => !open && setConfirmAction(null)}
        >
          <Modal.Container placement="center">
            <Modal.Dialog
              aria-label="تایید عملیات"
              className="max-w-[420px] rounded-[24px] bg-white p-5"
              dir="rtl"
            >
              <Modal.Body className="flex flex-col gap-4 p-0">
                <p className="text-base font-medium text-(--dash-ink)">
                  آیا از انجام «{ACTION_LABELS[confirmAction] ?? "این عملیات"}» مطمئن هستید؟
                </p>
                <div className="flex items-center justify-end gap-3">
                  <Button
                    className="rounded-full px-6"
                    variant="secondary"
                    isDisabled={isSubmitting}
                    onPress={() => setConfirmAction(null)}
                  >
                    لغو
                  </Button>
                  <Button
                    className="rounded-full bg-(--dash-action) px-6 text-white"
                    isDisabled={isSubmitting}
                    onPress={() => {
                      const action = confirmAction;
                      if (!action) return;
                      // Keep the dialog open until the request returns, then close it.
                      void (async () => {
                        try {
                          const directTarget =
                            directReferRestore && (action === "refer" || action === "restore")
                              ? `dept:${TOWN_MANAGER_DEPARTMENT_ID}`
                              : undefined;
                          await run(action, directTarget);
                        } finally {
                          setConfirmAction(null);
                        }
                      })();
                    }}
                  >
                    تایید
                  </Button>
                </div>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}
      {pending === "refer" && (
        <ReferralDialog
          isOpen
          isSending={isSubmitting}
          sendLabel="ارجاع نامه"
          onBack={() => setPending(null)}
          onOpenChange={(open) => !open && setPending(null)}
          onSend={async (recipients, priority) => {
            if (recipients.length !== 1) {
              setError("فقط یک گیرنده باید انتخاب شود");
              return;
            }
            await run("refer", recipients[0], priority);
          }}
        />
      )}
      {pending === "restore" && (
        <SendToDialog
          isOpen
          hideSave
          hideSearch
          error={error}
          isSending={isSubmitting}
          sendLabel="بازگردانی نامه"
          onBack={() => setPending(null)}
          onOpenChange={(open) => !open && setPending(null)}
          onSave={() => undefined}
          onSend={async (recipients) => {
            if (recipients.length !== 1) {
              setError("فقط یک گیرنده باید انتخاب شود");
              return;
            }
            await run("restore", recipients[0]);
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------- Dialog content ------------------------------- */

export function CorrespondenceLetterDetailContent({
  letter,
  onAction,
}: {
  letter: LetterData;
  onAction?: (letter: LetterData, payload: OperationPayload) => void;
}) {
  const { role } = useActiveRole();
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [isDownloadingLetter, setIsDownloadingLetter] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLinking, setIsLinking] = useState(false);
  // One key per letter, kept across retries so the server can drop duplicates.
  const linkKeyRef = useRef<string | null>(null);
  useEffect(() => {
    linkKeyRef.current = null;
  }, [letter.apiId]);
  const queryClient = useQueryClient();
  const pages = letter.pages?.length
    ? letter.pages
    : letter.apiId
      ? [letter.body ?? ""]
      : [letter.body ?? ""];
  const attachments: FileItem[] = letter.attachments.map((file) => toFileItem(file));

  const downloadFile = async (file: FileItem) => {
    const fileId = file.fileId ?? file.apiFileId;
    if (!letter.apiId || !fileId) {
      toast.danger("شناسه فایل یافت نشد");
      return;
    }
    const key = `${file.name}-${file.size}-${file.flowId ?? ""}`;
    setDownloadingKey(key);
    try {
      const url = await fetchLetterFileUrl(letter.apiId, fileId, role, file.flowId);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.danger(getErrorMessage(error, "دانلود فایل با خطا مواجه شد"));
    } finally {
      setDownloadingKey(null);
    }
  };

  const previewFile = async (file: FileItem) => {
    const fileId = file.fileId ?? file.apiFileId;
    if (!letter.apiId || !fileId) {
      toast.danger("شناسه فایل یافت نشد");
      return;
    }
    try {
      const url = await fetchLetterFileUrl(letter.apiId, fileId, role, file.flowId);
      setPreviewUrl(url);
    } catch {
      toast.danger("این فایل فعلاً قابل نمایش نیست");
    }
  };

  const closePreview = () => setPreviewUrl(null);

  const companyForSendToCompany =
    linkSendTargetCompany(letter.linkSendTarget) ?? letter.company ?? "واحد صنعتی";
  const hasLinkSendTarget = Boolean(linkSendTargetCompany(letter.linkSendTarget)) && !hidesSendToCompany(role);

  const handleSendToCompany = async () => {
    if (!letter.apiId) {
      toast.danger("شناسه نامه یافت نشد");
      return;
    }
    setIsLinking(true);
    const idempotencyKey = linkKeyRef.current ?? crypto.randomUUID();
    linkKeyRef.current = idempotencyKey;
    try {
      await runLetterOperation(
        letter.apiId,
        "linkLetterToTarget",
        {
          comment: "",
          files: [],
          uploadedFiles: [],
          priority: letter.priority,
        },
        role,
        idempotencyKey,
      );
      linkKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ["industry", "letter"] });
      await queryClient.invalidateQueries({ queryKey: ["industry", "letters"] });
      toast.success("عملیات با موفقیت انجام شد");
    } catch (error) {
      // The API layer already toasts HTTP errors; toast only local ones.
      if (!(error instanceof ApiError)) {
        toast.danger(getErrorMessage(error, "انجام عملیات ممکن نشد"));
      }
    } finally {
      setIsLinking(false);
    }
  };

  const downloadLetter = async () => {
    if (!letter.apiId) {
      toast.danger("شناسه نامه یافت نشد");
      return;
    }
    setIsDownloadingLetter(true);
    try {
      const { blob, contentDisposition } = await fetchLetterPrint(letter.apiId, role);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const fromHeader = contentDisposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1];
      const fallbackName = (letter.title || letter.number || "نامه").replace(/[\\/:*?"<>|]/g, "-");
      link.download = decodeURIComponent(fromHeader || fallbackName) || "نامه.pdf";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.danger(getErrorMessage(error, "دانلود فایل با خطا مواجه شد"));
    } finally {
      setIsDownloadingLetter(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-5 rounded-[24px] bg-[#EEEEEE] p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-6 gap-y-4 rounded-[20px] bg-white p-5 md:grid-cols-5">
          <div className="col-span-2 flex items-start md:col-span-3">
            <div className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-full bg-[#BDBDBD]" />
              <h3 className="text-lg font-medium text-[#222222] md:text-2xl">
                {letter.title || "بدون عنوان"}
              </h3>
            </div>
          </div>

          <DetailField label="وضعیت">
            <LetterTimelineStatusChip status={letter.status} className={DETAIL_CHIP_CLASS} />
          </DetailField>
          <DetailField label="ارسال از">
            <span className="text-sm text-[#222222] md:text-base">{letter.sender || "---"}</span>
          </DetailField>

          <DetailField label="شماره نامه">
            <span className="text-right text-sm text-[#222222] md:text-base" dir="ltr">{letter.number || "---"}</span>
          </DetailField>
          <DetailField label="تاریخ">
            <span className="text-right text-sm text-[#222222] md:text-base" dir="ltr">{splitDateTime(letter.date || "").date}</span>
          </DetailField>
          <DetailField label="اولویت">
            <PriorityChip priority={letter.priority} className={DETAIL_CHIP_CLASS} />
          </DetailField>
          <DetailField label="طبقه بندی">
            <LetterTimelineClassificationChip classification={letter.classification} className={DETAIL_CHIP_CLASS} />
          </DetailField>
          <DetailField label="ارسال به">
            <span className="text-sm text-[#222222] md:text-base">{letter.receiver || "---"}</span>
          </DetailField>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>محتوای نامه</SectionTitle>
            <button className="inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-full bg-[#1D7BF2] px-3 text-[11px] text-white transition-opacity hover:opacity-90 disabled:opacity-60" type="button" onClick={() => void downloadLetter()} disabled={isDownloadingLetter}>
              {isDownloadingLetter ? <Spinner size="sm" color="current" /> : <DownloadIcon className="size-3" />} دانلود فایل
            </button>
          </div>
          <LetterBodyViewer html={pages.length === 1 ? letter.bodyHtml : undefined} pages={pages} />
        </div>

        {attachments.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <AttachmentsTitle variant="summary" />
            <div className="flex flex-wrap gap-2" dir="ltr">
              {attachments.map((file) => (
                <FileChip
                  key={`${file.name}-${file.size}`}
                  file={file}
                  variant="summary"
                  isLoading={downloadingKey === `${file.name}-${file.size}-${file.flowId ?? ""}`}
                  onDownload={() => void downloadFile(file)}
                  onPreview={
                    getExt(file.name) === "png" || getExt(file.name) === "jpg" || getExt(file.name) === "jpeg"
                      ? () => void previewFile(file)
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {letter.apiId ? (
        <LetterTimeline letter={letter} onDownloadFile={downloadFile} onPreviewFile={previewFile} downloadingKey={downloadingKey} />
      ) : (
        <p className="mt-5 px-1 text-xs text-[#8A8A8A]">سابقه‌ای برای این نامه ثبت نشده است.</p>
      )}

      <div className="mt-5 flex flex-wrap items-center md:pl-30 justify-end">
        <AcceptLetterButton letter={letter} />
        {hasLinkSendTarget && (
          <SendToCompanyButton
            company={companyForSendToCompany}
            disabled={isLinking || !(letter.status === "waiting" || letter.status === "underReview")}
            onClick={() => void handleSendToCompany()}
          />
        )}
      </div>

      <OperationsPanel letter={letter} onAction={(payload) => onAction?.(letter, payload)} />

      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
            <button
              aria-label="بستن"
              className="absolute -top-3 -right-3 flex size-8 items-center justify-center rounded-full bg-white text-black shadow"
              type="button"
              onClick={closePreview}
            >
              ×
            </button>
            <img alt="پیش‌نمایش" className="max-h-[90vh] max-w-[90vw] rounded-lg" src={previewUrl} />
          </div>
        </div>
      )}
    </>
  );
}