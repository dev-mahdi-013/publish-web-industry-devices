import { Button } from "@heroui/react";
import { DataTable } from "@/shared/components/DataTable";
import { DateTimeBadges } from "@/shared/components/DateTimeBadges";
import { MobileField } from "@/shared/components/MobileFeed";
import { type SafetyRow } from "@/features/safety-status/data";

function InspectButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      aria-label="بازدید و ثبت وضعیت"
      className="w-full rounded-full px-4 text-[13px] lg:w-auto"
      size="sm"
      variant="primary"
      onPress={onClick}
    >
      بازدید و ثبت وضعیت
    </Button>
  );
}

type SafetyRequestsTableProps = {
  rows: SafetyRow[];
  onInspect: (row: SafetyRow) => void;
};

/** Requests list: company, land code, safety rank, inspection date and the inspection action. */
export function SafetyRequestsTable({ rows, onInspect }: SafetyRequestsTableProps) {
  const cells = rows.map((row) => [
    <span className="font-medium whitespace-nowrap text-(--dash-ink)">{row.company}</span>,
    <span className="whitespace-nowrap text-(--dash-ink)" dir="ltr">
      {row.companyCode}
    </span>,
    <span className="flex justify-start">
      <DateTimeBadges date={row.inspectionDate} time={row.inspectionTime} />
    </span>,
    <span className="flex justify-start">
      <InspectButton onClick={() => onInspect(row)} />
    </span>,
  ]);

  return (
    <DataTable
      columns={["نام شرکت", "کد تفصیلی", "تاریخ درخواست", "عملیات"]}
      headerDividers
      minWidthClassName="min-w-[880px]"
      rows={cells}
    />
  );
}

/** The same request as a card, for the mobile layout of the page. */
export function SafetyRequestCard({
  row,
  onInspect,
}: {
  row: SafetyRow;
  onInspect: (row: SafetyRow) => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="نام شرکت" value={row.company} />
        <MobileField isBold isLtr label="کد تفصیلی" value={row.companyCode} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <DateTimeBadges date={row.inspectionDate} time={row.inspectionTime} />
      </div>

      <InspectButton onClick={() => onInspect(row)} />
    </article>
  );
}