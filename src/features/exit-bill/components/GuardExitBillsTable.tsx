import { Button } from "@heroui/react";
import informationIconUrl from "@/assets/images/icons/information.svg";
import { cn } from "@/lib/cn";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { ExitBillRow } from "../data";
import { DateBadges } from "./ExitBillsTable";
import { PlateBadge } from "./PlateBadge";

function GuardActionButton({
  row,
  label,
  fullWidth = false,
  onClick,
}: {
  row: ExitBillRow;
  label: string;
  fullWidth?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      aria-label={`${label} ${row.subscription}`}
      className={cn("gap-1.5", fullWidth ? "w-full" : "w-full lg:mx-auto lg:w-[100px]")}
      size="sm"
      variant="primary"
      onPress={onClick}
    >
      <img alt="" aria-hidden className="size-4" src={informationIconUrl} />
      <span>{label}</span>
    </Button>
  );
}

type GuardExitBillsTableProps = {
  rows: ExitBillRow[];
  actionLabel: string;
  onView: (row: ExitBillRow) => void;
};

export function GuardExitBillsTable({ rows, actionLabel, onView }: GuardExitBillsTableProps) {
  const cells = rows.map((row) => [
    <span className="whitespace-nowrap text-(--dash-ink)" dir="ltr">
      {row.subscription}
    </span>,
    <PlateBadge plate={row.plate} />,
    <span className="whitespace-nowrap">{row.vehicleType}</span>,
    <span className="whitespace-nowrap">{row.loadType}</span>,
    <DateBadges row={row} />,
    <span className="font-medium whitespace-nowrap text-(--dash-ink)">{row.issuer}</span>,
    <GuardActionButton label={actionLabel} row={row} onClick={() => onView(row)} />,
  ]);

  return (
    <DataTable
      columns={[
        "شماره قبض",
        "پلاک",
        "نوع خودرو",
        "نوع بار",
        "تاریخ صدور",
        "صادرکننده",
        "عملیات",
      ]}
      headerDividers
      minWidthClassName="min-w-[1080px]"
      rows={cells}
    />
  );
}

export function GuardExitBillCard({
  row,
  actionLabel,
  onView,
}: {
  row: ExitBillRow;
  actionLabel: string;
  onView: (row: ExitBillRow) => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold isLtr label="شماره قبض" value={row.subscription} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">پلاک</span>
          <PlateBadge plate={row.plate} />
        </div>
        <MobileField label="نوع خودرو" value={row.vehicleType} />
        <MobileField label="نوع بار" value={row.loadType} />
        <MobileField isBold label="صادرکننده" value={row.issuer} />
      </div>

      <DateBadges row={row} />

      <GuardActionButton fullWidth label={actionLabel} row={row} onClick={() => onView(row)} />
    </article>
  );
}
