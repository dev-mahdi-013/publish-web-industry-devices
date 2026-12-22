import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import type { TechnicalWarnRow } from "../api/technical-warns.api";

function RowActions({ onView }: { onView: () => void }) {
  return (
    <Button className="w-full gap-1 lg:w-auto" size="sm" onPress={onView}>
      ویرایش
    </Button>
  );
}

export function TechnicalWarnsTable({
  rows,
  pager,
  onEdit,
}: {
  rows: TechnicalWarnRow[];
  pager: ReactNode;
  onEdit: (row: TechnicalWarnRow) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <DataTable
        columns={["نام شرکت", "کد تفصیلی", "نام مأمور ثبت کننده", "توضیحات", "تاریخ", "عملیات"]}
        headerDividers
        minWidthClassName="min-w-[900px]"
        rows={rows.map((row) => [
          <span className="font-medium whitespace-nowrap">{row.company}</span>,
          <span className="font-medium whitespace-nowrap" dir="ltr">{row.code}</span>,
          <span className="whitespace-nowrap">{row.agent}</span>,
          <span className="block max-w-[260px] truncate" title={row.description}>{row.description || "——"}</span>,
          <span className="whitespace-nowrap" dir="ltr">{row.date}</span>,
          <RowActions onView={() => onEdit(row)} />,
        ])}
      />
      {pager}
    </div>
  );
}

export function TechnicalWarnCard({ row, onEdit }: { row: TechnicalWarnRow; onEdit: (row: TechnicalWarnRow) => void }) {
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="نام شرکت" value={row.company} />
        <MobileField isLtr label="کد تفصیلی" value={row.code} />
        <MobileField label="نام مأمور ثبت کننده" value={row.agent} />
        <MobileField label="توضیحات" value={row.description || "——"} />
        <MobileField isLtr label="تاریخ" value={row.date} />
      </div>
      <RowActions onView={() => onEdit(row)} />
    </article>
  );
}
