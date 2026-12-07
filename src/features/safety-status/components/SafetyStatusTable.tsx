import informationIconUrl from "@/assets/images/icons/information.svg";
import { DataTable } from "@/shared/components/DataTable";
import { DateTimeBadges } from "@/shared/components/DateTimeBadges";
import { MobileField } from "@/shared/components/MobileFeed";
import { getSafetyLevel, type SafetyRow } from "../data";

const unregisteredChipClassName =
  "inline-flex h-5 w-[134px] items-center justify-center rounded-full border border-(--dash-accent) bg-(--dash-accent-soft) text-micro leading-4 font-medium whitespace-nowrap text-(--dash-accent)";

/** The safety percentage with its 102×8 bar (fills from the left), like the design. */
function SafetyScore({ score }: { score: number | null }) {
  if (score === null)
    return (
      <span className="flex w-[134px]" dir="ltr">
        <span className={unregisteredChipClassName} dir="rtl">
          ثبت نشده
        </span>
      </span>
    );

  const level = getSafetyLevel(score);

  return (
    <span className="flex w-[134px] items-center gap-2 whitespace-nowrap" dir="ltr">
      <span className="mt-[2px] w-6 text-end text-xs font-medium text-(--dash-ink)">{score}%</span>
      <span className="relative h-2 w-[102px] overflow-hidden rounded-full bg-(--dash-safety-track)">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${score}%`, backgroundColor: level.color }} />
      </span>
    </span>
  );
}

function ViewButton({ row, onClick }: { row: SafetyRow; onClick: () => void }) {
  return (
    <button
      aria-label={`مشاهده جزئیات وضعیت ایمنی ${row.companyCode}`}
      className="mx-auto mt-2 inline-flex h-[32px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[16px] bg-(--dash-view-action) text-sm leading-4 whitespace-nowrap text-white transition-opacity hover:opacity-90 lg:mt-0 lg:w-[84px]"
      type="button"
      onClick={onClick}
    >
      <img alt="" aria-hidden className="size-[14px]" src={informationIconUrl} />
      مشاهده
    </button>
  );
}

type SafetyStatusTableProps = {
  rows: SafetyRow[];
  onView: (row: SafetyRow) => void;
};

/** «وضعیت ایمنی»: every company with its safety rank, inspection time and a details action. */
export function SafetyStatusTable({ rows, onView }: SafetyStatusTableProps) {
  const cells = rows.map((row) => [
    <span className="font-medium whitespace-nowrap text-(--dash-ink)">{row.company}</span>,
    <span className="whitespace-nowrap text-(--dash-ink)" dir="ltr">
      {row.companyCode}
    </span>,
    <SafetyScore score={row.score} />,
    <DateTimeBadges date={row.inspectionDate} time={row.inspectionTime} />,
    <ViewButton onClick={() => onView(row)} row={row} />,
  ]);

  return (
    <DataTable
      columns={["نام شرکت", "کد تفصیلی", "رتبه ایمنی", "تاریخ بازدید", "جزئیات"]}
      headerDividers
      minWidthClassName="min-w-[880px]"
      rows={cells}
    />
  );
}

/** The same safety record as a card, for the mobile layout of the page. */
export function SafetyStatusCard({ row, onView }: { row: SafetyRow; onView: (row: SafetyRow) => void }) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="نام شرکت" value={row.company} />
        <MobileField isBold isLtr label="کد تفصیلی" value={row.companyCode} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">رتبه ایمنی</span>
          <SafetyScore score={row.score} />
        </div>
        <MobileField label="نام مأمور" value={row.inspector} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <DateTimeBadges date={row.inspectionDate} time={row.inspectionTime} />
      </div>

      <ViewButton onClick={() => onView(row)} row={row} />
    </article>
  );
}
