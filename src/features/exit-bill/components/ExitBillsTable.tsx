import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import informationIconUrl from "@/assets/images/icons/information.svg";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { ExitBillRow } from "../data";
import { ExitBillStatusChip } from "./ExitBillStatusChip";
import { PlateBadge } from "./PlateBadge";

// The issue date reads bigger on the mobile card and keeps the small table size from lg up.
const badgeClassName =
  "inline-flex items-center gap-1 rounded-full bg-(--dash-meta-chip) px-2 py-1 text-sm text-(--dash-muted) lg:text-xs";

function DateBadges({ row }: { row: ExitBillRow }) {
  return (
    // The min width keeps the «تاریخ صدور» column wide enough for both chips instead of clipping them.
    <span className="flex min-w-[170px] items-center gap-2 whitespace-nowrap">
      <span className={badgeClassName}>
        <img alt="" aria-hidden className="size-2.5 mt-[-2px]" src={clockIconUrl} />
        <span className="mt-[2px]" dir="ltr">
          {row.time}
        </span>
      </span>
      <span className={badgeClassName}>
        <img alt="" aria-hidden className="size-2.5 mt-[-2px]" src={calendarIconUrl} />
        <span className="mt-[2px]" dir="ltr">
          {row.date}
        </span>
      </span>
    </span>
  );
}

function ViewButton({ row, onClick }: { row: ExitBillRow; onClick: () => void }) {
  return (
    <button
      aria-label={`مشاهده جزئیات قبض ${row.subscription}`}
      className={`mx-auto mt-2 inline-flex h-[32px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[16px] bg-(--dash-view-action) text-sm leading-4 whitespace-nowrap text-white transition-opacity hover:opacity-90 lg:mt-0 lg:w-[84px]`}
      type="button"
      onClick={onClick}
    >
      <img alt="" aria-hidden className="size-[14px]" src={informationIconUrl} />
      مشاهده
    </button>
  );
}

type ExitBillsTableProps = {
  rows: ExitBillRow[];
  onView: (row: ExitBillRow) => void;
};

/** «لیست قبض های خروج»: every exit bill with its plate, load and a details action. */
export function ExitBillsTable({ rows, onView }: ExitBillsTableProps) {
  const cells = rows.map((row) => [
    <span className="whitespace-nowrap text-(--dash-ink)" dir="ltr">
      {row.subscription}
    </span>,
    <span className="font-medium whitespace-nowrap text-(--dash-ink)">{row.issuer}</span>,
    <PlateBadge plate={row.plate} />,
    <span className="whitespace-nowrap">{row.vehicleType}</span>,
    <span className="whitespace-nowrap">{row.loadType}</span>,
    <DateBadges row={row} />,
    <ExitBillStatusChip acceptedDate={row.acceptedDate} createdDate={row.createdDate} />,
    <ViewButton onClick={() => onView(row)} row={row} />,
  ]);

  return (
    <DataTable
      columns={[
        "شماره اشتراک",
        "نام شرکت صادر کننده",
        "پلاک",
        "نوع خودرو",
        "نوع بار",
        "تاریخ صدور",
        "وضعیت",
        "جزئیات",
      ]}
      headerDividers
      minWidthClassName="min-w-[1040px]"
      rows={cells}
    />
  );
}

/** The same exit bill as a card, for the mobile layout of the page. */
export function ExitBillCard({ row, onView }: { row: ExitBillRow; onView: (row: ExitBillRow) => void }) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold isLtr label="شماره اشتراک" value={row.subscription} />
        <MobileField isBold label="نام شرکت صادر کننده" value={row.issuer} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">پلاک</span>
          <PlateBadge plate={row.plate} />
        </div>
        <MobileField label="نوع خودرو" value={row.vehicleType} />
        <MobileField label="نوع بار" value={row.loadType} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <DateBadges row={row} />
        <ExitBillStatusChip acceptedDate={row.acceptedDate} createdDate={row.createdDate} />
      </div>

      <ViewButton onClick={() => onView(row)} row={row} />
    </article>
  );
}
