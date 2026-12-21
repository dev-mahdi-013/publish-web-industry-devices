import informationIconUrl from "@/assets/images/icons/information.svg";
import { Button, Table } from "@heroui/react";
import { useRef } from "react";
import { useFillHeight } from "@/shared/hooks/useFillHeight";
import type { TechnicalLandRow } from "../api/technical-lands.api";

type TechnicalLandsTableProps = {
  lands: TechnicalLandRow[];
  onView: (land: TechnicalLandRow) => void;
};

const headerCellClassName =
  "bg-(--dash-table-head) text-start text-label font-medium text-(--dash-muted) whitespace-nowrap";
const cellClassName = "py-4 text-note whitespace-nowrap";

export function BranchSizeChip({ size, usage }: { size: string; usage: string }) {
  return (
    <span className="inline-flex shrink-0 flex-col items-start" dir="ltr">
      <span className="flex h-[18px] items-center justify-center rounded-t-[10px] border border-b-0 border-(--dash-ink) bg-(--dash-share-size-tint) px-2 text-[10px] leading-none whitespace-nowrap">
        {size}
      </span>
      <span className="flex h-[18px] items-center justify-center rounded-b-[10px] border border-t-0 border-(--dash-ink) bg-(--dash-share-tint) px-2 text-[10px] leading-none whitespace-nowrap">
        {usage}
      </span>
    </span>
  );
}

export function ViewLandButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button
      aria-label="مشاهده اطلاعات واحد صنعتی"
      className={`min-w-[84px] gap-1.5 px-4 text-[13px] ${className ?? ""}`}
      size="sm"
      variant="primary"
      onPress={onClick}
    >
      <img alt="" aria-hidden className="size-4" src={informationIconUrl} />
      <span className="leading-none">اطلاعات</span>
    </Button>
  );
}

export function TechnicalLandsTable({ lands, onView }: TechnicalLandsTableProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollHeight = useFillHeight(cardRef, 230);

  return (
    <div ref={cardRef} className="relative flex w-full max-w-full flex-1 flex-col overflow-hidden rounded-[20px] bg-white">
      <Table className="relative flex w-full flex-1 flex-col overflow-hidden bg-transparent p-0">
        <Table.ScrollContainer className="overflow-auto" style={scrollHeight ? { height: scrollHeight } : undefined}>
          <Table.Content aria-label="لیست واحدهای صنعتی" className="min-w-[760px] bg-transparent">
            <Table.Header className="sticky top-0 z-10">
              <Table.Column className={headerCellClassName} isRowHeader>
                کد تفصیلی
              </Table.Column>
              <Table.Column className={headerCellClassName}>سایز</Table.Column>
              <Table.Column className={headerCellClassName}>مالک</Table.Column>
              <Table.Column className={headerCellClassName}>سایزهای انشعاب</Table.Column>
              <Table.Column className={`${headerCellClassName} w-32`}>عملیات</Table.Column>
            </Table.Header>
            <Table.Body items={lands}>
              {(land) => (
                <Table.Row id={land.id}>
                  <Table.Cell className={cellClassName}>
                    <span dir="ltr">{land.code}</span>
                  </Table.Cell>
                  <Table.Cell className={cellClassName}>{land.meterage}</Table.Cell>
                  <Table.Cell className={cellClassName}>
                    <span className="block max-w-[260px] truncate">{land.owner}</span>
                  </Table.Cell>
                  <Table.Cell className={cellClassName}>
                    {land.branches.length === 0 ? (
                      <span className="text-(--dash-muted)">——</span>
                    ) : (
                      <span className="flex flex-nowrap items-center gap-1.5">
                        {land.branches.map((branch) => (
                          <BranchSizeChip key={branch.id} size={branch.size} usage={branch.usage} />
                        ))}
                      </span>
                    )}
                  </Table.Cell>
                  <Table.Cell>
                    <ViewLandButton onClick={() => onView(land)} />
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
