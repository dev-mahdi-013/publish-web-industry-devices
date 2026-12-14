import informationIconUrl from "@/assets/images/icons/information.svg";
import { Button } from "@heroui/react";
import { unitRowLabels, unitTableColumns } from "../constants";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { IndustrialUnitRow } from "../data";

const identityChipClassName =
  "inline-flex h-6 items-center justify-center rounded-full bg-(--dash-meta-chip) px-2.5 text-xs whitespace-nowrap text-(--dash-muted)";
// The mobile card shows the identity block smaller than the table does.
const identityChipMobileClassName =
  "inline-flex h-5 items-center justify-center rounded-full bg-(--dash-meta-chip) px-2 text-[10px] whitespace-nowrap text-(--dash-muted)";

function ViewButton({ row, onClick }: { row: IndustrialUnitRow; onClick: () => void }) {
  return (
    <Button
      aria-label={`مشاهده واحدهای صنعتی ${row.company}`}
      className="w-full gap-1.5 lg:mx-auto lg:w-[84px]"
      size="sm"
      variant="primary"
      onPress={onClick}
    >
      <img alt="" aria-hidden className="size-4" src={informationIconUrl} />
      <span className="text-[13px] mt-1 md:mt-[2px]">مشاهده</span>
    </Button>
  );
}

type IndustrialUnitsTableProps = {
  rows: IndustrialUnitRow[];
  onView: (row: IndustrialUnitRow) => void;
};

/** Industrial units: every company with its owner, identity chip, unit count and a details action. */
export function IndustrialUnitsTable({ rows, onView }: IndustrialUnitsTableProps) {
  const cells = rows.map((row) => [
    <span className="font-medium whitespace-nowrap text-(--dash-ink)">{row.company}</span>,
    <span className="whitespace-nowrap text-(--dash-ink)">{row.owner}</span>,
    <span className="whitespace-nowrap text-(--dash-ink)" dir="ltr">
      {row.phone}
    </span>,
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className={identityChipClassName}>{row.identity}</span>
      <span className="text-(--dash-ink)" dir="ltr">
        {row.identityNumber}
      </span>
    </span>,
    <ViewButton onClick={() => onView(row)} row={row} />,
  ]);

  return (
    <DataTable
      columns={[...unitTableColumns]}
      headerDividers
      minWidthClassName="min-w-[880px]"
      rows={cells}
    />
  );
}

/** The same unit record as a card, for the mobile layout of the page. */
export function IndustrialUnitCard({
  row,
  onView,
}: {
  row: IndustrialUnitRow;
  onView: (row: IndustrialUnitRow) => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label={unitRowLabels.company} value={row.company} />
        <MobileField label={unitRowLabels.owner} value={row.owner} />
        <MobileField isLtr label={unitRowLabels.phone} value={row.phone} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">{unitRowLabels.identity}</span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className={identityChipMobileClassName}>{row.identity}</span>
            <span className="text-xs text-(--dash-ink)" dir="ltr">
              {row.identityNumber}
            </span>
          </span>
        </div>
      </div>

      <ViewButton onClick={() => onView(row)} row={row} />
    </article>
  );
}
