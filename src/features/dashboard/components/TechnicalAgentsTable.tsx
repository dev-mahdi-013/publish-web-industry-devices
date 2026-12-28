import { TrashBinTrashIcon } from "@solar-icons/react/linear/trash-bin-trash";
import { Button, Table } from "@heroui/react";
import { useRef } from "react";
import { useFillHeight } from "@/shared/hooks/useFillHeight";
import type { TechnicalAgentRecord } from "../api/technical-agents.api";

type TechnicalAgentsTableProps = {
  agents: TechnicalAgentRecord[];
  isGuard: boolean;
  onView: (agent: TechnicalAgentRecord) => void;
  onRemove: (agent: TechnicalAgentRecord) => void;
};

const headerCellClassName =
  "bg-(--dash-table-head) text-start text-label font-medium text-(--dash-muted) whitespace-nowrap";
const cellClassName = "py-4 text-note whitespace-nowrap";

export function TechnicalAgentsTable({ agents, isGuard, onView, onRemove }: TechnicalAgentsTableProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollHeight = useFillHeight(cardRef, 230);

  return (
    <div ref={cardRef} className="relative flex w-full max-w-full flex-1 flex-col overflow-hidden rounded-[20px] bg-white">
      <Table className="relative flex w-full flex-1 flex-col overflow-hidden bg-transparent p-0">
        <Table.ScrollContainer className="overflow-auto" style={scrollHeight ? { height: scrollHeight } : undefined}>
          <Table.Content
            aria-label={isGuard ? "مدیریت نگهبانان" : "لیست مامورین"}
            className="min-w-[560px] bg-transparent"
          >
            <Table.Header className="sticky top-0 z-10">
              <Table.Column className={headerCellClassName} isRowHeader>
                نام و نام خانوادگی
              </Table.Column>
              <Table.Column className={headerCellClassName}>شماره تماس</Table.Column>
              <Table.Column className={`${headerCellClassName} w-64`}>
                {isGuard ? "تاریخ نصب و عزل" : "تاریخ عزل و نصب"}
              </Table.Column>
              <Table.Column className={`${headerCellClassName} ${isGuard ? "w-28" : "w-24"}`}>
                {isGuard ? "اعمال" : "جزئیات"}
              </Table.Column>
            </Table.Header>
            <Table.Body items={agents}>
              {(agent) => (
                <Table.Row id={agent.id}>
                  <Table.Cell className={cellClassName}>{agent.name}</Table.Cell>
                  <Table.Cell className={cellClassName}>
                    <span dir="ltr">{agent.phone}</span>
                  </Table.Cell>
                  <Table.Cell className={cellClassName}>
                    <span dir="ltr">{agent.period}</span>
                  </Table.Cell>
                  <Table.Cell>
                    {isGuard ? (
                      <Button
                        aria-label={`عزل ${agent.name}`}
                        className="min-w-[84px] gap-1.5 rounded-full text-sm"
                        isDisabled={!agent.isActive}
                        size="sm"
                        variant="danger"
                        onPress={() => onRemove(agent)}
                      >
                        <TrashBinTrashIcon className="size-4" />
                        عزل
                      </Button>
                    ) : (
                      <Button
                        aria-label={`مشاهده ${agent.name}`}
                        className={`min-w-[84px] text-sm ${agent.isActive ? "" : "opacity-50"}`}
                        isDisabled={!agent.isActive}
                        size="sm"
                        onPress={() => onView(agent)}
                      >
                        مشاهده
                      </Button>
                    )}
                  </Table.Cell>
                </Table.Row>
              )}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </div>
  );
}
