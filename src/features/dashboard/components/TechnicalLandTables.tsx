import calendarIconUrl from "@/assets/images/icons/calendar.svg";
import clockIconUrl from "@/assets/images/icons/clock.svg";
import eyeIconUrl from "@/assets/images/icons/eye.svg";
import { useState, type ReactNode } from "react";
import {
  formatAmount,
  wasteStatusStyles,
  wastewaterAlertStatusStyles,
  waterStatusStyles,
  type WaterRow,
  type WasteRow,
  type WastewaterAlertRow,
} from "@/features/contracts/data";
import { ActionIconButton } from "@/shared/components/ActionIconButton";
import { DataTable } from "@/shared/components/DataTable";
import { SimplePagination } from "@/shared/components/SimplePagination";
import { StatusChip } from "@/shared/components/StatusChip";
import type { TablePager } from "@/shared/types/api";
import type { TechnicalLandRow } from "../api/technical-lands.api";
import { TechnicalMeterDialog } from "./TechnicalMeterDialog";

const badgeClassName =
  "inline-flex items-center gap-1 rounded-full bg-(--dash-meta-chip) px-2 pt-1.5 pb-1 text-xs text-(--dash-muted)";

type TableProps<T> = {
  rows: T[];
  isLoading: boolean;
  pager: TablePager;
  mobileRows: T[];
  mobileFooter: ReactNode;
};

export function TechnicalWaterTable({
  rows: source,
  isLoading,
  pager,
  mobileRows,
  mobileFooter,
  land,
}: TableProps<WaterRow> & { land: TechnicalLandRow }) {
  const [meterRow, setMeterRow] = useState<WaterRow | null>(null);

  const cellsOf = (list: WaterRow[]) =>
    list.map((row) => [
      <span className="whitespace-nowrap">{row.previous}</span>,
      <span className="whitespace-nowrap">{row.current}</span>,
      <span className="whitespace-nowrap">{row.consumption}</span>,
      <span className="whitespace-nowrap">{row.excess}</span>,
      <span className="whitespace-nowrap">{row.agent}</span>,
      <StatusChip className="h-5 w-20" tone={waterStatusStyles[row.status].tone}>
        {waterStatusStyles[row.status].label}
      </StatusChip>,
      <span className="whitespace-nowrap text-(--dash-danger)">{row.alerts}</span>,
      <span className="flex items-center gap-2 whitespace-nowrap">
        <span className={badgeClassName}>
          <img alt="" aria-hidden className="size-2.5 shrink-0 -translate-y-0.5" src={clockIconUrl} />
          {row.time}
        </span>
        <span className={badgeClassName}>
          <img alt="" aria-hidden className="size-2.5 shrink-0 -translate-y-0.5" src={calendarIconUrl} />
          {row.date}
        </span>
      </span>,
      <ActionIconButton label="مشاهده" onClick={() => setMeterRow(row)}>
        <img alt="" aria-hidden className="size-[15px]" src={eyeIconUrl} />
      </ActionIconButton>,
    ]);

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        columns={[
          "کارکرد قبلی",
          "کارکرد فعلی",
          "مصرف آب",
          "مصرف مازاد",
          "توسط",
          "وضعیت",
          "اخطار",
          "ایجاد",
          "عملیات",
        ]}
        emptyMessage="موردی برای این واحد ثبت نشده است."
        headerDividers
        isLoading={isLoading}
        minWidthClassName="min-w-[980px]"
        mobileCards
        mobileFooter={mobileFooter}
        mobileRows={cellsOf(mobileRows)}
        rows={cellsOf(source)}
      />

      <div className="hidden px-2 lg:block">
        <SimplePagination {...pager} />
      </div>

      <TechnicalMeterDialog
        land={land}
        row={meterRow}
        onOpenChange={(isOpen) => {
          if (!isOpen) setMeterRow(null);
        }}
      />
    </div>
  );
}

export function TechnicalWasteTable({
  rows: source,
  isLoading,
  pager,
  mobileRows,
  mobileFooter,
}: TableProps<WasteRow>) {
  const cellsOf = (list: WasteRow[]) =>
    list.map((row) => {
      const status = wasteStatusStyles[row.status];
      return [
        <span className="whitespace-nowrap">{row.wasteCount}</span>,
        <span className="whitespace-nowrap">{row.debrisCount}</span>,
        <span className="whitespace-nowrap">{formatAmount(row.wasteCost)} ریال</span>,
        <span className="whitespace-nowrap">{formatAmount(row.debrisCost)} ریال</span>,
        <StatusChip tone={status.tone}>{status.label}</StatusChip>,
        <span className="whitespace-nowrap" dir="ltr">
          {row.date}
        </span>,
      ];
    });

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        columns={["تعداد زباله", "تعداد نخاله", "هزینه زباله", "هزینه نخاله", "وضعیت", "تاریخ"]}
        emptyMessage="موردی برای این واحد ثبت نشده است."
        headerDividers
        isLoading={isLoading}
        minWidthClassName="min-w-[900px]"
        mobileCards
        mobileFooter={mobileFooter}
        mobileRows={cellsOf(mobileRows)}
        rows={cellsOf(source)}
      />

      <div className="hidden px-2 lg:block">
        <SimplePagination {...pager} />
      </div>
    </div>
  );
}

export function TechnicalWarnsTable({
  rows: source,
  isLoading,
  pager,
  mobileRows,
  mobileFooter,
}: TableProps<WastewaterAlertRow>) {
  const cellsOf = (list: WastewaterAlertRow[]) =>
    list.map((row) => {
      const status = wastewaterAlertStatusStyles[row.status];
      return [
        <span className="whitespace-nowrap">{row.agent}</span>,
        <span className="whitespace-nowrap">{row.description}</span>,
        <StatusChip tone={status.tone}>{status.label}</StatusChip>,
        <span className="whitespace-nowrap" dir="ltr">
          {row.date}
        </span>,
      ];
    });

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        columns={["نام مأمور ثبت کننده", "توضیحات", "وضعیت", "تاریخ"]}
        emptyMessage="موردی برای این واحد ثبت نشده است."
        headerDividers
        isLoading={isLoading}
        minWidthClassName="min-w-[820px]"
        mobileCards
        mobileFooter={mobileFooter}
        mobileRows={cellsOf(mobileRows)}
        rows={cellsOf(source)}
      />

      <div className="hidden px-2 lg:block">
        <SimplePagination {...pager} />
      </div>
    </div>
  );
}
