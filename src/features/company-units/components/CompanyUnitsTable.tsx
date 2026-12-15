import { Button } from "@heroui/react";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import { unitActionLabels, unitRowLabels, unitTableColumns } from "../constants";
import type { CompanyUnitRow } from "../data";

const identityChipClassName =
  "inline-flex h-6 items-center justify-center rounded-full bg-(--dash-meta-chip) px-2.5 text-xs whitespace-nowrap text-(--dash-muted)";
// The mobile card shows the identity block smaller than the table does.
const identityChipMobileClassName =
  "inline-flex h-5 items-center justify-center rounded-full bg-(--dash-meta-chip) px-2 text-[10px] whitespace-nowrap text-(--dash-muted)";

type RowActionsProps = {
  row: CompanyUnitRow;
  onEdit?: (row: CompanyUnitRow) => void;
  onManageLand?: (row: CompanyUnitRow) => void;
};

/** The two blue actions of a company: edit its information and manage its lands. */
function RowActions({ row, onEdit, onManageLand }: RowActionsProps) {
  return (
    <div className="flex w-full flex-col gap-2 lg:w-auto lg:flex-row lg:justify-center">
      <Button
        aria-label={`${unitActionLabels.manageLand} ${row.company}`}
        className="h-8 w-full rounded-full px-0 lg:w-[112px]"
        isDisabled={!onManageLand}
        size="sm"
        variant="primary"
        onPress={() => onManageLand?.(row)}
      >
        <span className="text-[13px]">{unitActionLabels.manageLand}</span>
      </Button>
      <Button
        aria-label={`${unitActionLabels.editInfo} ${row.company}`}
        className="h-8 w-full rounded-full px-0 lg:w-[112px]"
        isDisabled={!onEdit}
        size="sm"
        variant="primary"
        onPress={() => onEdit?.(row)}
      >
        <span className="text-[13px]">{unitActionLabels.editInfo}</span>
      </Button>
    </div>
  );
}

type CompanyUnitsTableProps = {
  rows: CompanyUnitRow[];
  onEdit?: (row: CompanyUnitRow) => void;
  onManageLand?: (row: CompanyUnitRow) => void;
};

/** Companies of the town: name, owner, phone, identity and the row actions. */
export function CompanyUnitsTable({ rows, onEdit, onManageLand }: CompanyUnitsTableProps) {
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
    <RowActions onEdit={onEdit} onManageLand={onManageLand} row={row} />,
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

/** The same company as a card, for the mobile layout of the page. */
export function CompanyUnitCard({
  row,
  onEdit,
  onManageLand,
}: RowActionsProps) {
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

      <RowActions onEdit={onEdit} onManageLand={onManageLand} row={row} />
    </article>
  );
}
