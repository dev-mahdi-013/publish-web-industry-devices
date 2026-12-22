import eyeIconUrl from "@/assets/images/icons/eye.svg";
import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { formatAmount, wasteStatusStyles } from "@/features/contracts/data";
import { DataTable } from "@/shared/components/DataTable";
import { MobileField } from "@/shared/components/MobileFeed";
import { StatusChip } from "@/shared/components/StatusChip";
import type { TechnicalWasteRow } from "../api/technical-waste.api";

function RowActions({ onView }: { onView: () => void }) {
  return (
    <Button className="w-full gap-1 lg:w-auto" size="sm" onPress={onView}>
      <img alt="" aria-hidden className="size-4 me-1" src={eyeIconUrl} />
      مشاهده
    </Button>
  );
}

export function TechnicalWasteTable({
  rows: source,
  isLoading,
  pager,
  onView,
}: {
  rows: TechnicalWasteRow[];
  isLoading: boolean;
  pager: ReactNode;
  onView: (row: TechnicalWasteRow) => void;
}) {
  const cellsOf = (list: TechnicalWasteRow[]) =>
    list.map((row) => {
      const status = wasteStatusStyles[row.status];
      return [
        <span className="font-medium whitespace-nowrap">{row.company}</span>,
        <span className="font-medium whitespace-nowrap" dir="ltr">
          {row.code}
        </span>,
        <span className="whitespace-nowrap">{formatAmount(row.garbageCount)}</span>,
        <span className="whitespace-nowrap">{formatAmount(row.wasteCount)}</span>,
        <span className="whitespace-nowrap">{formatAmount(row.garbageCost)} ریال</span>,
        <span className="whitespace-nowrap">{formatAmount(row.wasteCost)} ریال</span>,
        <StatusChip className="!h-[20px] !pt-[6px] !text-[9px]" tone={status.tone}>{status.label}</StatusChip>,
        <span className="whitespace-nowrap" dir="ltr">
          {row.date}
        </span>,
        <RowActions onView={() => onView(row)} />,
      ];
    });

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        columns={[
          "نام شرکت",
          "کد اقتصادی",
          "تعداد زباله",
          "تعداد نخاله",
          "هزینه زباله",
          "هزینه نخاله",
          "وضعیت",
          "تاریخ",
          "عملیات",
        ]}
        emptyMessage="موردی برای این واحد ثبت نشده است."
        headerDividers
        isLoading={isLoading}
        minWidthClassName="min-w-[980px]"
        rows={cellsOf(source)}
      />
      {pager}
    </div>
  );
}

export function TechnicalWasteCard({ row, onView }: { row: TechnicalWasteRow; onView: (row: TechnicalWasteRow) => void }) {
  const status = wasteStatusStyles[row.status];
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <MobileField isBold label="نام شرکت" value={row.company} />
        <MobileField isLtr label="کد اقتصادی" value={row.code} />
        <MobileField label="تعداد زباله" value={formatAmount(row.garbageCount)} />
        <MobileField label="تعداد نخاله" value={formatAmount(row.wasteCount)} />
        <MobileField label="هزینه زباله" value={`${formatAmount(row.garbageCost)} ریال`} />
        <MobileField label="هزینه نخاله" value={`${formatAmount(row.wasteCost)} ریال`} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption text-(--dash-muted)">وضعیت</span>
          <StatusChip className="!h-[20px] !pt-[6px] !text-[9px]" tone={status.tone}>{status.label}</StatusChip>
        </div>
        <MobileField isLtr label="تاریخ" value={row.date} />
      </div>

      <Button className="w-full gap-1" size="sm" onPress={() => onView(row)}>
        <img alt="" aria-hidden className="size-4 me-1" src={eyeIconUrl} />
        مشاهده
      </Button>
    </article>
  );
}
