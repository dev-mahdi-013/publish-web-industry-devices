import { DataTable } from "@/shared/components/DataTable";

type TabTableProps = {
  table: { columns: readonly string[]; rows: readonly (readonly string[])[] };
};

/** Read-only report tables of the secondary contract tabs. */
export function TabTable({ table }: TabTableProps) {
  return (
    <DataTable
      columns={[...table.columns]}
      minWidthClassName="min-w-[680px]"
      mobileCards
      rows={table.rows.map((row) => row.map((cell) => <span className="whitespace-nowrap">{cell}</span>))}
    />
  );
}
