import informationIconUrl from "@/assets/images/icons/information.svg";
import { Button, Table } from "@heroui/react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useFillHeight } from "@/shared/hooks/useFillHeight";
import { useNow } from "@/shared/hooks/useNow";
import { formatDuration, formatRemaining, type Contract } from "../data";
import { ContractBalance } from "./ContractBalance";
import { ContractChip } from "./ContractChip";

type ContractsTableProps = {
  contracts: Contract[];
  hiddenColumns?: Set<number>;
  onOpen: (contract: Contract) => void;
};

const headerCellClassName =
  "bg-(--dash-table-head) text-start text-label font-medium text-(--dash-muted) whitespace-nowrap";
const cellClassName = "py-4 text-note whitespace-nowrap";

type ColumnDef = {
  id: string;
  label: string;
  headerClassName?: string;
  cellClassName?: string;
  cell: (contract: Contract, age: string | undefined) => ReactNode;
};

/** Contracts list — same officers-style table as the HR page, scrolls horizontally when narrow. */
export function ContractsTable({ contracts, hiddenColumns, onOpen }: ContractsTableProps) {
  const now = useNow();
  // The sample pager repeats a code on the first page, so rows get their own unique key.
  const rows = contracts.map((contract, index) => ({ ...contract, rowKey: `${contract.code}-${index}` }));
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollHeight = useFillHeight(cardRef);

  const allColumns: ColumnDef[] = [
    {
      id: "code",
      label: "کد تفصیلی",
      cell: (contract) => contract.code,
    },
    {
      id: "area",
      label: "متراژ",
      cell: (contract) => `${contract.area.toLocaleString("en-US")} متر`,
    },
    {
      id: "owner",
      label: "مالک",
      cellClassName: "whitespace-normal",
      cell: (contract) => <span className="block max-w-[230px]">{contract.owner}</span>,
    },
    {
      id: "balance",
      label: "موجودی حساب",
      cell: (contract, age) => (
        <ContractBalance age={age} amount={contract.balance} align="start" />
      ),
    },
    {
      id: "access",
      label: "محدودیت دسترسی",
      cell: (contract) => {
        const remaining = formatRemaining(contract.limitEndsAt, now, "   |   ");
        return (
          <ContractChip tone={remaining ? "danger" : "success"}>
            {remaining ?? "ندارد"}
          </ContractChip>
        );
      },
    },
    {
      id: "shares",
      label: "تعداد اشتراک",
      cell: (contract) => contract.shares,
    },
    {
      id: "actions",
      label: "عملیات",
      headerClassName: "w-32",
      cell: (contract) => (
        <Button
          className="h-8 min-w-[72px] gap-1.5 rounded-full px-4 text-[13px]"
          size="sm"
          variant="primary"
          onPress={() => onOpen(contract)}
        >
          <img alt="" aria-hidden className="size-4" src={informationIconUrl} />
          <span className="leading-none">اطلاعات</span>
        </Button>
      ),
    },
  ];

  const visibleColumns = allColumns.filter(
    (column, index) => column.id === "actions" || !hiddenColumns?.has(index),
  );

  return (
    <div ref={cardRef} className="relative flex w-full max-w-full flex-1 flex-col overflow-hidden rounded-[20px] bg-white">
      <Table className="relative flex w-full flex-1 flex-col overflow-hidden bg-transparent p-0">
        <Table.ScrollContainer className="overflow-auto" style={scrollHeight ? { height: scrollHeight } : undefined}>
          <Table.Content aria-label="لیست قراردادها" className="min-w-[760px] bg-transparent">
            <Table.Header className="sticky top-0 z-10">
              {visibleColumns.map((column, index) => (
                <Table.Column
                  key={column.id}
                  className={cn(headerCellClassName, column.headerClassName)}
                  isRowHeader={index === 0}
                >
                  {column.label}
                </Table.Column>
              ))}
            </Table.Header>
            <Table.Body items={rows}>
              {(contract) => {
                const age =
                  contract.balance !== null && contract.balance < 0 && contract.debtSince
                    ? formatDuration(now - contract.debtSince)
                    : contract.balanceAge;

                return (
                  <Table.Row id={contract.rowKey}>
                    {visibleColumns.map((column) => (
                      <Table.Cell
                        key={column.id}
                        className={cn(cellClassName, column.cellClassName)}
                      >
                        {column.cell(contract, age)}
                      </Table.Cell>
                    ))}
                  </Table.Row>
                );
              }}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </div>
  );
}
