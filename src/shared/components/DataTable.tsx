import { Spinner, Table } from "@heroui/react";
import { useRef, type Key, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useFillHeight } from "@/shared/hooks/useFillHeight";

type DataTableProps = {
  /** Plain labels, or nodes such as a header checkbox. */
  columns: ReactNode[];
  rows: ReactNode[][];
  onRowClick?: (index: number) => void;
  minWidthClassName?: string;
  /** Keep the short vertical separators between the header cells. */
  headerDividers?: boolean;
  /** Horizontal padding of the header and body cells, e.g. "px-4". */
  cellPaddingClassName?: string;
  /** Background of the table card; white unless the design of the page asks otherwise. */
  containerBackgroundClassName?: string;
  /** Background of the header cells; the grey table head unless a page overrides it. */
  headerCellBackgroundClassName?: string;
  /** Extra classes of the scrolling body; its height is filled automatically from the screen. */
  scrollClassName?: string;
  /** Shows a loading overlay inside the card while the rows are being fetched. */
  isLoading?: boolean;
  /** Shown inside the table body when there are no rows. */
  emptyMessage?: ReactNode;
  /** Extra background classes for a row, by its index. */
  rowClassName?: (index: number) => string;
  /** Below `lg` show each row as a boxed card with the column labels, instead of a wide table. */
  mobileCards?: boolean;
  /** Cards of the mobile feed, when it holds more rows than the page of the table. */
  mobileRows?: ReactNode[][];
  /** Rendered after the mobile cards, e.g. the sentinel of the endless feed. */
  mobileFooter?: ReactNode;
  /** Indexes of columns hidden by the table toolbar. */
  hiddenColumns?: Set<number>;
  /** Node shown in the first header cell, e.g. an action button. */
  headerAction?: ReactNode;
};

const headerCellClassName = "text-start text-label font-medium text-(--dash-muted) whitespace-nowrap";
const cellClassName = "py-4 text-note whitespace-nowrap bg-inherit";

/** Officers-style table card (white, rounded, sticky header) used by the contract report tabs. */
export function DataTable({
  columns,
  rows,
  onRowClick,
  minWidthClassName = "min-w-[760px]",
  headerDividers = false,
  cellPaddingClassName = "",
  containerBackgroundClassName = "bg-white",
  headerCellBackgroundClassName = "bg-(--dash-table-head)",
  isLoading = false,
  emptyMessage,
  scrollClassName = "overflow-auto",
  rowClassName,
  mobileCards = false,
  mobileRows,
  mobileFooter,
  hiddenColumns,
  headerAction,
}: DataTableProps) {
  const visibleIndexes = columns
    .map((_, index) => index)
    .filter((index) => !hiddenColumns?.has(index));
  const items = rows.map((cells, index) => ({ cells, rowKey: index }));
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollHeight = useFillHeight(cardRef);

  return (
    <div
      ref={cardRef}
      className={cn(
        "relative flex w-full max-w-full flex-1 flex-col overflow-hidden rounded-[20px]",
        // The mobile cards carry their own white, so the container stays clear there.
        mobileCards ? "bg-transparent lg:bg-white" : containerBackgroundClassName,
      )}
    >
      {!isLoading && (
      <Table
        className={cn(
          "relative flex w-full flex-1 flex-col overflow-hidden bg-transparent p-0",
          mobileCards && "hidden lg:flex",
        )}
      >
        <Table.ScrollContainer className={scrollClassName} style={scrollHeight ? { height: scrollHeight } : undefined}>
          <Table.Content
            aria-label="جدول"
            className={cn("bg-transparent", minWidthClassName)}
            onRowAction={onRowClick ? (key: Key) => onRowClick(Number(key)) : undefined}
          >
            <Table.Header className="sticky top-0 z-10">
              {visibleIndexes.map((index, position) => (
                <Table.Column
                  key={index}
                  className={cn(
                    headerCellClassName,
                    headerCellBackgroundClassName,
                    cellPaddingClassName,
                    !headerDividers && "after:hidden",
                  )}
                  isRowHeader={position === 0}
                >
                  {position === 0 && headerAction ? headerAction : columns[index]}
                </Table.Column>
              ))}
            </Table.Header>
            <Table.Body items={items}>
              {(item) => (
                <Table.Row id={item.rowKey} className={cn(rowClassName ? rowClassName(item.rowKey) : "bg-white", onRowClick && "cursor-pointer")}>
                  {visibleIndexes.map((cellIndex) => (
                    <Table.Cell key={cellIndex} className={cn(cellClassName, cellPaddingClassName)}>
                      {item.cells[cellIndex]}
                    </Table.Cell>
                  ))}
                </Table.Row>
              )}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      )}
      {!isLoading && mobileCards && (
        <div className="flex flex-col gap-3 lg:hidden">
          {(mobileRows ?? rows).map((cells, rowIndex) => (
            <div
              key={rowIndex}
              className={cn(
                "rounded-[16px] border border-(--dash-border) p-4",
                rowClassName ? rowClassName(rowIndex) : "bg-white",
              )}
            >
              {visibleIndexes.map((cellIndex) => {
                const cell = cells[cellIndex];
                const label = cellIndex === 0 && headerAction ? "" : columns[cellIndex];
                const hasLabel = typeof label === "string" ? label.trim() !== "" : Boolean(label);

                if (!hasLabel) {
                  return (
                    <div key={cellIndex} className="pb-1 text-note">
                      {cell}
                    </div>
                  );
                }

                return (
                  <div
                    key={cellIndex}
                    className="flex items-start justify-between gap-3 border-b border-(--dash-border) py-2 last:border-0"
                  >
                    <span className="shrink-0 text-caption text-(--dash-muted)">{label}</span>
                    <span className="min-w-0 flex-1 text-start text-label text-(--dash-ink)">{cell}</span>
                  </div>
                );
              })}
            </div>
          ))}
          {mobileFooter}
        </div>
      )}
      {!isLoading && rows.length === 0 && emptyMessage && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex justify-center bg-white px-4 py-6 text-note text-(--dash-muted)">
          {emptyMessage}
        </div>
      )}
      {isLoading && (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-(--dash-track) px-4 py-6 text-label text-(--dash-muted)">
          <Spinner size="sm" />
          در حال دریافت اطلاعات...
        </div>
      )}
    </div>
  );
}
