import eyeViewIconUrl from "@/assets/images/icons/eye-view.svg";
import { EyeIcon } from "@solar-icons/react/linear/eye";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { OfficeLetter } from "../data";
import { useActiveRole } from "../hooks/useOfficeLetters";
import { LetterTimelineClassificationChip, LetterTimelineStatusChip, PriorityChip } from "./LetterChip";

/** «عملیات» button of a letter row: a 24px blue circle with the design's eye icon. */
function RowActionButton({ row, onClick }: { row: OfficeLetter; onClick: () => void }) {
  return (
    <button
      aria-label={`مشاهده نامه ${row.title}`}
      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-(--dash-view-action) text-white transition-opacity hover:opacity-90"
      type="button"
      onClick={onClick}
    >
      {/* The design draws the eye at 14.6 × 11.68. */}
      <img alt="" aria-hidden className="h-[11.68px] w-[14.6px]" src={eyeViewIconUrl} />
    </button>
  );
}

/** «مشاهده» action of a letter card, the same button the industrial units table uses. */
function ViewButton({ row, onClick }: { row: OfficeLetter; onClick: () => void }) {
  return (
    <button
      aria-label={`مشاهده نامه ${row.title}`}
      className="mx-auto mt-2 inline-flex h-[32px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[16px] bg-(--dash-view-action) text-sm leading-4 whitespace-nowrap text-white transition-opacity hover:opacity-90 lg:mt-0 lg:w-[84px]"
      type="button"
      onClick={onClick}
    >
      <EyeIcon className="size-[14px]" strokeWidth={1.8} />
      مشاهده
    </button>
  );
}

type LettersTableProps = {
  rows: OfficeLetter[];
  onOpen: (letter: OfficeLetter) => void;
};

/** «مکاتبات اداری» table: sender, receiver, subject, number, status, priority, classification and date. */
export function LettersTable({ rows, onOpen }: LettersTableProps) {
  const { roleId } = useActiveRole();

  /** `seen` maps a role id to a timestamp. No entry for this role means the letter is unread. */
  const isUnread = (row: OfficeLetter) => {
    if (!roleId) return false;

    const seenValue = row.seen?.[roleId];
    if (seenValue == null) return true;

    const updated = row.updatedDate;
    if (updated == null) return false;

    return Number(seenValue) < Number(updated);
  };

  const rowClassName = (index: number) => {
    const row = rows[index];
    return row && isUnread(row) ? "bg-[#F3F3F3]" : "bg-white";
  };
  const cells = rows.map((row) => [
    <span className="font-medium whitespace-nowrap text-(--dash-ink)">{row.sender}</span>,
    <span className="whitespace-nowrap text-(--dash-ink)">{row.receiver}</span>,
    <span className="block max-w-[220px] truncate text-(--dash-ink)">{row.title}</span>,
    <span className="whitespace-nowrap text-(--dash-ink)" dir="ltr">
      {row.number}
    </span>,
    <LetterTimelineStatusChip status={row.status} className="px-2.5 py-1 leading-4" />,
    <PriorityChip priority={row.priority} />,
    <LetterTimelineClassificationChip classification={row.classification} className="px-2.5 py-1 leading-4" />,
    <span className="font-medium whitespace-nowrap text-(--dash-ink)" dir="ltr">
      {row.date}
    </span>,
    <RowActionButton onClick={() => onOpen(row)} row={row} />,
  ]);

  return (
    <DataTable
      columns={[
        "ارسال از",
        "ارسال به",
        "تیتر",
        "شماره",
        "وضعیت",
        "اولویت",
        "طبقه بندی",
        "تاریخ",
        "عملیات",
      ]}
      headerDividers
      minWidthClassName="min-w-[1120px]"
      rows={cells}
      rowClassName={rowClassName}
    />
  );
}

/** The same letter as a card, for the mobile layout of the page. */
export function LetterCard({ row, onOpen }: { row: OfficeLetter; onOpen: () => void }) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="ارسال از" value={row.sender} />
        <MobileField label="ارسال به" value={row.receiver} />
        <MobileField label="تیتر" value={row.title} />
        <MobileField isLtr label="شماره" value={row.number} />
        <MobileField isLtr label="تاریخ" value={row.date} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">وضعیت</span>
          <LetterTimelineStatusChip status={row.status} className="px-2.5 py-1 leading-4" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">اولویت</span>
          <PriorityChip priority={row.priority} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">طبقه بندی</span>
          <LetterTimelineClassificationChip classification={row.classification} className="px-2.5 py-1 leading-4" />
        </div>
      </div>

      <ViewButton onClick={onOpen} row={row} />
    </article>
  );
}
