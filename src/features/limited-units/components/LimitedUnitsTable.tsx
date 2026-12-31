import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { LimitedUnitRow } from "../data";

export function LimitedUnitDuration({ row }: { row: LimitedUnitRow }) {
  const hasDebt = row.debtDays !== null;
  const description = row.limitDescription;

  if (!hasDebt && !description) return <span className="text-(--dash-muted)">——</span>;

  const debtNode = hasDebt ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-(--dash-ink)">
      <span className="font-medium text-(--dash-danger)">{row.debtDays}</span>
      <span>روز بدهکاری</span>
    </span>
  ) : null;

  if (debtNode && description) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5 text-(--dash-ink)">
        {debtNode}
        <span className="text-(--dash-muted)">|</span>
        <span className="min-w-0 break-words">{description}</span>
      </span>
    );
  }

  if (debtNode) return debtNode;

  return <span className="min-w-0 break-words text-(--dash-ink)">{description}</span>;
}

export function LimitedUnitsTable({ rows }: { rows: LimitedUnitRow[] }) {
  const cells = rows.map((row) => [
    <span className="font-medium whitespace-nowrap text-(--dash-ink)">{row.company}</span>,
    <span className="whitespace-nowrap text-(--dash-ink)" dir="ltr">
      {row.economicCode}
    </span>,
    <span className="whitespace-nowrap text-(--dash-ink)">{row.amount}</span>,
    <LimitedUnitDuration row={row} />,
  ]);

  return (
    <DataTable
      columns={["نام شرکت", "کد اقتصادی", "متراژ", "مدت"]}
      headerDividers
      minWidthClassName="min-w-[680px]"
      rows={cells}
    />
  );
}

export function LimitedUnitCard({ row }: { row: LimitedUnitRow }) {
  return (
    <article className="flex flex-col gap-2.5 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <MobileField isBold label="نام شرکت" value={row.company} />
      <MobileField isLtr label="کد اقتصادی" value={row.economicCode} />
      <MobileField label="متراژ" value={String(row.amount)} />
      <div className="flex flex-col items-start gap-1">
        <span className="text-caption text-(--dash-muted)">مدت</span>
        <span className="block w-full min-w-0 text-label leading-6">
          <LimitedUnitDuration row={row} />
        </span>
      </div>
    </article>
  );
}
