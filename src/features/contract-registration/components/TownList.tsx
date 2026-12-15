import { Radio, RadioGroup, Table } from "@heroui/react";
import type { TownOption } from "../data";

type TownListProps = {
  towns: TownOption[];
  value: string;
  onChange: (townId: string) => void;
};

const headerCellClassName =
  "bg-(--dash-table-head) text-start text-label font-medium text-(--dash-muted) whitespace-nowrap";
const cellClassName = "py-4 text-note whitespace-nowrap";

function TownRadio({ id, name }: { id: string; name: string }) {
  return (
    <Radio value={id} className="m-0">
      <Radio.Content className="flex w-full flex-row items-center justify-start gap-3 text-[15px] text-(--dash-ink)">
        <Radio.Control className="[--field-background:var(--dash-radio-bg)]">
          <Radio.Indicator />
        </Radio.Control>
        <span className="text-sm">{name}</span>
      </Radio.Content>
    </Radio>
  );
}

/**
 * Town list of the design. From `lg` up it is the HR-style table with a radio per row;
 * below `lg` each town becomes a boxed card with its radio.
 */
export function TownList({ towns, value, onChange }: TownListProps) {
  return (
    <RadioGroup aria-label="لیست شهرک های صنعتی استان" className="w-full" value={value} onChange={onChange}>
      <div className="relative hidden w-full max-w-full flex-1 flex-col overflow-hidden rounded-[20px] bg-white lg:flex">
        <Table className="relative flex w-full flex-1 flex-col overflow-hidden bg-transparent p-0">
          <Table.ScrollContainer className="overflow-auto">
            <Table.Content aria-label="لیست شهرک های صنعتی استان" className="min-w-[260px] bg-transparent">
              <Table.Header className="sticky top-0 z-10">
                <Table.Column className={headerCellClassName} isRowHeader>
                  لیست شهرک های صنعتی استان
                </Table.Column>
              </Table.Header>
              <Table.Body items={towns}>
                {(town) => (
                  <Table.Row id={town.id}>
                    <Table.Cell className={cellClassName}>
                      <TownRadio id={town.id} name={town.name} />
                    </Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>

      <div className="flex max-h-[250px] flex-col gap-3 overflow-auto lg:hidden">
        {towns.map((town) => (
          <div key={town.id} className="rounded-[20px] border border-(--dash-border) bg-white p-4">
            <TownRadio id={town.id} name={town.name} />
          </div>
        ))}
      </div>
    </RadioGroup>
  );
}
