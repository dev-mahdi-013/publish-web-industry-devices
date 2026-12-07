import { Switch, Table } from "@heroui/react";
import { useRef } from "react";
import { useFillHeight } from "@/shared/hooks/useFillHeight";
import type { Agent } from "../data";
import { DismissAgentButton } from "./DismissAgentButton";

type AgentsTableProps = {
  agents: Agent[];
  startIndex: number;
  onRemove: (agent: Agent) => void;
  onToggle: (agent: Agent) => void;
  /** The «دسترسی» column only exists for the «معاونت» tab. */
  showAccess?: boolean;
  /** Deputy access the page has toggled, keyed by agent id (the service does not return it). */
  deputyAccess?: Record<string, boolean>;
  /** The agent whose access change is still being saved. */
  pendingAgentId?: string;
};

const headerCellClassName =
  "bg-(--dash-table-head) text-start text-label font-medium text-(--dash-muted) whitespace-nowrap";
const cellClassName = "py-4 text-note whitespace-nowrap";

/** Officers-style table of the HR page: white rounded card with a sticky header. */
export function AgentsTable({
  agents,
  startIndex,
  onRemove,
  onToggle,
  showAccess = false,
  deputyAccess = {},
  pendingAgentId,
}: AgentsTableProps) {
  const rows = agents.map((agent, index) => ({ ...agent, rowNumber: startIndex + index }));
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollHeight = useFillHeight(cardRef);

  return (
    <div ref={cardRef} className="relative flex w-full max-w-full flex-1 flex-col overflow-hidden rounded-[20px] bg-white">
      <Table className="relative flex w-full flex-1 flex-col overflow-hidden bg-transparent p-0">
        <Table.ScrollContainer className="overflow-auto" style={scrollHeight ? { height: scrollHeight } : undefined}>
          <Table.Content
            aria-label="لیست مامورین"
            className={showAccess ? "min-w-[660px] bg-transparent" : "min-w-[560px] bg-transparent"}
          >
            <Table.Header className="sticky top-0 z-10">
              <Table.Column className={headerCellClassName} isRowHeader>
                نام و نام خانوادگی
              </Table.Column>
              <Table.Column className={headerCellClassName}>شماره تماس</Table.Column>
              <Table.Column className={`${headerCellClassName} w-64`}>تاریخ عزل و نصب</Table.Column>
              {showAccess && <Table.Column className={`${headerCellClassName} w-24`}>دسترسی</Table.Column>}
              <Table.Column className={`${headerCellClassName} w-24`}>اعمال</Table.Column>
            </Table.Header>
            <Table.Body items={rows}>
              {(agent) => (
                <Table.Row id={agent.id}>
                  <Table.Cell className={cellClassName}>
                    {agent.rowNumber}. {agent.name}
                  </Table.Cell>
                  <Table.Cell className={cellClassName}>
                    <span dir="ltr">{agent.phone}</span>
                  </Table.Cell>
                  <Table.Cell className={cellClassName}>
                    <span dir="ltr">{agent.period}</span>
                  </Table.Cell>
                  {showAccess && (
                    <Table.Cell>
                      <span className="flex items-center gap-2">
                        <Switch
                          aria-label="دسترسی"
                          isDisabled={pendingAgentId === agent.userId || !agent.isActive}
                          isSelected={Boolean(deputyAccess[agent.id])}
                          size="sm"
                          onChange={() => onToggle(agent)}
                        >
                          <Switch.Content>
                            <Switch.Control>
                              <Switch.Thumb />
                            </Switch.Control>
                          </Switch.Content>
                        </Switch>
                      </span>
                    </Table.Cell>
                  )}
                  <Table.Cell>
                    <DismissAgentButton agent={agent} onConfirm={() => onRemove(agent)} />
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
