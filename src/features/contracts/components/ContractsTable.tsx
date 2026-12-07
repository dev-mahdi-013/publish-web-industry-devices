import informationIconUrl from "@/assets/images/icons/information.svg";
import { Button, Table } from "@heroui/react";
import { useRef } from "react";
import { useFillHeight } from "@/shared/hooks/useFillHeight";
import { useNow } from "@/shared/hooks/useNow";
import { formatDuration, formatRemaining, type Contract } from "../data";
import { ContractBalance } from "./ContractBalance";
import { ContractChip } from "./ContractChip";

type ContractsTableProps = {
  contracts: Contract[];
  onOpen: (contract: Contract) => void;
};

const headerCellClassName =
  "bg-(--dash-table-head) text-start text-label font-medium text-(--dash-muted) whitespace-nowrap";
const cellClassName = "py-4 text-note whitespace-nowrap";

/** Contracts list — same officers-style table as the HR page, scrolls horizontally when narrow. */
export function ContractsTable({ contracts, onOpen }: ContractsTableProps) {
  const now = useNow();
  // The sample pager repeats a code on the first page, so rows get their own unique key.
  const rows = contracts.map((contract, index) => ({ ...contract, rowKey: `${contract.code}-${index}` }));
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollHeight = useFillHeight(cardRef);

  return (
    <div ref={cardRef} className="relative flex w-full max-w-full flex-1 flex-col overflow-hidden rounded-[20px] bg-white">
      <Table className="relative flex w-full flex-1 flex-col overflow-hidden bg-transparent p-0">
        <Table.ScrollContainer className="overflow-auto" style={scrollHeight ? { height: scrollHeight } : undefined}>
          <Table.Content aria-label="لیست قراردادها" className="min-w-[760px] bg-transparent">
            <Table.Header className="sticky top-0 z-10">
              <Table.Column className={headerCellClassName} isRowHeader>
                کد تفصیلی
              </Table.Column>
              <Table.Column className={headerCellClassName}>متراژ</Table.Column>
              <Table.Column className={headerCellClassName}>مالک</Table.Column>
              <Table.Column className={headerCellClassName}>موجودی حساب</Table.Column>
              <Table.Column className={headerCellClassName}>محدودیت دسترسی</Table.Column>
              <Table.Column className={headerCellClassName}>تعداد اشتراک</Table.Column>
              <Table.Column className={`${headerCellClassName} w-32`}>عملیات</Table.Column>
            </Table.Header>
            <Table.Body items={rows}>
              {(contract) => {
                const remaining = formatRemaining(contract.limitEndsAt, now, " | ");
                const accessLabel = remaining ?? "ندارد";
                const accessTone = remaining ? "danger" : "success";
                const age =
                  contract.balance !== null && contract.balance < 0 && contract.debtSince
                    ? formatDuration(now - contract.debtSince)
                    : contract.balanceAge;

                return (
                <Table.Row id={contract.rowKey}>
                  <Table.Cell className={`${cellClassName} font-bold`}>{contract.code}</Table.Cell>
                  <Table.Cell className={cellClassName}>
                    {contract.area.toLocaleString("en-US")} متر
                  </Table.Cell>
                  <Table.Cell className={`${cellClassName} whitespace-normal`}>
                    <span className="block max-w-[230px]">{contract.owner}</span>
                  </Table.Cell>
                  <Table.Cell className={cellClassName}>
                    <ContractBalance age={age} amount={contract.balance} align="start" />
                  </Table.Cell>
                  <Table.Cell className={cellClassName}>
                    <ContractChip tone={accessTone}>{accessLabel}</ContractChip>
                  </Table.Cell>
                  <Table.Cell className={cellClassName}>{contract.shares}</Table.Cell>
                  <Table.Cell>
                    <Button
                      className="h-8 min-w-[72px] gap-1.5 rounded-full px-4 text-[13px]"
                      size="sm"
                      variant="primary"
                      onPress={() => onOpen(contract)}
                    >
                      <img alt="" aria-hidden className="size-4" src={informationIconUrl} />
                      <span className="leading-none">اطلاعات</span>
                    </Button>
                  </Table.Cell>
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
