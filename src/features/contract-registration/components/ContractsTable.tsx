import { Input, Spinner, Table, TextField } from "@heroui/react";
import { useRef, type ReactNode } from "react";
import { useFillHeight } from "@/shared/hooks/useFillHeight";
import type { ContractRow } from "../data";

type ContractsTableProps = {
  rows: ContractRow[];
  selectedId: string | null;
  /** The row whose detail code is being edited, if any. */
  editingId: string | null;
  draftCode: string;
  /** Rows of the mobile feed; it grows as the user scrolls. */
  mobileRows: ContractRow[];
  /** Rendered after the mobile cards, e.g. the sentinel of the endless feed. */
  mobileFooter?: ReactNode;
  /** Shows a loading note inside the table card while the rows are being fetched. */
  isLoading?: boolean;
  /** Shown when there are no rows. */
  emptyMessage?: ReactNode;
  onSelect: (id: string) => void;
  onDraftChange: (value: string) => void;
};

const headerCellClassName =
  "bg-(--dash-table-head) text-start text-label font-medium text-(--dash-muted) whitespace-nowrap";
const cellClassName = "py-4 text-sm whitespace-nowrap";

/** Code of a row: the edit input while editing, a grey box when selected, plain text otherwise. */
function CodeValue({ row, isSelected, isEditing, draftCode, onDraftChange }: {
  row: ContractRow;
  isSelected: boolean;
  isEditing: boolean;
  draftCode: string;
  onDraftChange: (value: string) => void;
}) {
  if (isEditing) {
    return (
      <TextField
        aria-label="کد تفصیلی"
        autoFocus
        value={draftCode}
        onChange={onDraftChange}
      >
        <Input
          className="h-8 w-40 rounded-xl bg-(--field-muted) px-3 text-sm text-(--dash-ink)"
          dir="ltr"
          onClick={(event) => event.stopPropagation()}
        />
      </TextField>
    );
  }
  if (isSelected) {
    // The selected row shows its code in a grey box, as in the design.
    return (
      <span className="inline-block rounded-xl border border-(--dash-border) bg-(--dash-track) px-3 py-1">
        {row.code}
      </span>
    );
  }
  return <>{row.code}</>;
}

/**
 * Contracts list. From `lg` up it is the HR-style table; below `lg` each row becomes a boxed card,
 * like the other lists of the app. A click selects a row; the selected row's code can be edited.
 */
export function ContractsTable({
  rows,
  selectedId,
  editingId,
  draftCode,
  mobileRows,
  mobileFooter,
  isLoading = false,
  emptyMessage,
  onSelect,
  onDraftChange,
}: ContractsTableProps) {
  // The table body only re-renders its cells when the item objects change, so the selection and
  // the editing state travel inside the items.
  const decorate = (list: ContractRow[]) =>
    list.map((row) => ({
      ...row,
      isSelected: row.id === selectedId,
      isEditing: row.id === editingId,
      draftCode: row.id === editingId ? draftCode : "",
    }));
  const items = decorate(rows);
  const mobileItems = decorate(mobileRows);
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollHeight = useFillHeight(cardRef);

  return (
    <>
      <div ref={cardRef} className="relative hidden w-full max-w-full flex-1 flex-col overflow-hidden rounded-[20px] bg-white lg:flex">
        {isLoading || (items.length === 0 && emptyMessage) ? (
          <div className="flex min-h-[300px] flex-1 items-center justify-center gap-2 px-4 py-10 text-label text-(--dash-muted)">
            {isLoading ? (
              <>
                <Spinner size="sm" />
                در حال دریافت اطلاعات...
              </>
            ) : (
              emptyMessage
            )}
          </div>
        ) : (
        <Table className="relative flex w-full flex-1 flex-col overflow-hidden bg-transparent p-0">
          <Table.ScrollContainer className="overflow-auto" style={scrollHeight ? { height: scrollHeight } : undefined}>
            <Table.Content
              aria-label="لیست قراردادها"
              className="min-w-[320px] bg-transparent"
              onRowAction={(key) => onSelect(String(key))}
            >
              <Table.Header className="sticky top-0 z-10">
                <Table.Column className={headerCellClassName} isRowHeader>
                  کد تفصیلی
                </Table.Column>
                <Table.Column className={headerCellClassName}>متراژ(متر)</Table.Column>
              </Table.Header>
              <Table.Body items={items}>
                {(row) => (
                  <Table.Row id={row.id} className="cursor-pointer">
                    <Table.Cell className={cellClassName}>
                      <CodeValue
                        draftCode={row.draftCode}
                        isEditing={row.isEditing}
                        isSelected={row.isSelected}
                        row={row}
                        onDraftChange={onDraftChange}
                      />
                    </Table.Cell>
                    <Table.Cell className={cellClassName}>{row.area.toLocaleString("en-US")}</Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
        )}
      </div>

      <div className="flex max-h-[250px] flex-col gap-3 overflow-auto lg:hidden">
        {!isLoading && mobileItems.length === 0 && emptyMessage && (
          <p className="flex min-h-[300px] items-center justify-center rounded-[20px] border border-(--dash-border) bg-white p-4 text-center text-label text-(--dash-muted)">
            {emptyMessage}
          </p>
        )}
        {mobileItems.map((row) => (
          <article
            key={row.id}
            className="flex cursor-pointer flex-col gap-2.5 rounded-[20px] border border-(--dash-border) bg-white p-4"
            onClick={() => onSelect(row.id)}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="shrink-0 text-caption text-(--dash-muted)">کد تفصیلی</span>
              <span className="min-w-0 text-label text-foreground">
                <CodeValue
                  draftCode={row.draftCode}
                  isEditing={row.isEditing}
                  isSelected={row.isSelected}
                  row={row}
                  onDraftChange={onDraftChange}
                />
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="shrink-0 text-caption text-(--dash-muted)">متراژ(متر)</span>
              <span className="min-w-0 text-label text-foreground">{row.area.toLocaleString("en-US")}</span>
            </div>
          </article>
        ))}
        {mobileFooter}
      </div>
    </>
  );
}
