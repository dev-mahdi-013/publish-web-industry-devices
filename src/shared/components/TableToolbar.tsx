import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { DownloadIcon } from "@solar-icons/react/linear/download";
import { ListVerticalIcon } from "@solar-icons/react/linear/list-vertical";
import { Button, Checkbox, Popover, Radio, RadioGroup } from "@heroui/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { OpaqueBackdrop } from "@/shared/components/OpaqueBackdrop";
import {
  TableFilterPanel,
  type TableFilterField,
} from "@/shared/components/TableFilterPanel";

function FunnelIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden className={className} fill="none" viewBox="0 0 16 16">
      <path
        d="M2.5 3.5h11l-4.2 5v4l-2.6 1.2V8.5l-4.2-5Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.3"
      />
    </svg>
  );
}

const triggerClassName =
  "flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-(--dash-field-soft) ps-2 pe-4 text-sm whitespace-nowrap text-[#18181B] disabled:cursor-not-allowed disabled:!opacity-30";

export type TableToolbarOption = { id: string; label: string };
export type TableToolbarColumn = { index: number; label: string };

type TableToolbarProps = {
  filterOptions?: readonly TableToolbarOption[];
  filter?: string;
  onFilterChange?: (filter: string) => void;
  filterFields?: readonly TableFilterField[];
  filterValues?: Record<string, string>;
  onApplyFilters?: (values: Record<string, string>) => void;
  onClearFilters?: () => void;
  sortOptions?: readonly TableToolbarOption[];
  sort?: string;
  onSortChange?: (sort: string) => void;
  columnOptions: readonly TableToolbarColumn[];
  hiddenColumns: Set<number>;
  onToggleColumn: (index: number) => void;
  onDownload?: () => void;
  isDownloading?: boolean;
  isDisabled?: boolean;
};

/** Table controls: change the column grouping and filter the current rows. */
export function TableToolbar({
  filterOptions = [],
  filter = "all",
  onFilterChange,
  filterFields,
  filterValues,
  onApplyFilters,
  onClearFilters,
  sortOptions,
  sort = "",
  onSortChange,
  columnOptions,
  hiddenColumns,
  onToggleColumn,
  onDownload,
  isDownloading = false,
  isDisabled = false,
}: TableToolbarProps) {
  const [openMenu, setOpenMenu] = useState<"filter" | "columns" | null>(null);
  const [filterOpenCount, setFilterOpenCount] = useState(0);
  const filterRef = useRef<HTMLButtonElement>(null);
  const columnsRef = useRef<HTMLButtonElement>(null);

  const toggle = (menu: "filter" | "columns") => setOpenMenu(openMenu === menu ? null : menu);
  const isPanelFilter = Boolean(filterFields && onApplyFilters && onClearFilters);
  const activeFilterCount = isPanelFilter
    ? (filterFields ?? []).filter((field) => Boolean(filterValues?.[field.id])).length
    : 0;
  const activeFilter = filterOptions.find((option) => option.id === filter);
  const filterLabel = isPanelFilter
    ? "فیلتر جدول"
    : filter !== "all" && activeFilter
      ? activeFilter.label
      : "فیلتر جدول";
  const isFilterActive = isPanelFilter ? activeFilterCount > 0 : filter !== "all";

  return (
    <>
      <OpaqueBackdrop isOpen={openMenu !== null} />

      <Popover
        isOpen={openMenu === "columns"}
        onOpenChange={(isOpen) => setOpenMenu(isOpen ? "columns" : null)}
      >
        <Button
          ref={columnsRef}
          aria-expanded={openMenu === "columns"}
          aria-label="ترتیب بندی"
          className={triggerClassName}
          isDisabled={isDisabled}
          type="button"
          onPress={() => toggle("columns")}
        >
          <span className="flex size-5 items-center justify-center text-[#18181B]">
            <ListVerticalIcon className="size-4" />
          </span>
          ترتیب بندی
          <AltArrowDownIcon
            className={cn("size-4 text-[#18181B]", openMenu === "columns" && "rotate-180")}
          />
        </Button>
        <Popover.Content
          className="w-[220px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl! bg-[#F8F8F8]! shadow-(--box-shadow)"
          offset={8}
          placement="bottom start"
          shouldFlip
          triggerRef={columnsRef}
        >
          <Popover.Dialog className="flex max-h-[min(560px,calc(100dvh-8rem))] flex-col gap-1 overflow-y-auto px-2 py-3 outline-none">
            {sortOptions && sortOptions.length > 0 && onSortChange ? (
              <RadioGroup
                aria-label="ترتیب بندی"
                className="flex flex-col gap-0 [&_[data-slot=radio]]:mt-0!"
                value={sort}
                onChange={(id) => {
                  onSortChange(id as string);
                  setOpenMenu(null);
                }}
              >
                {sortOptions.map((option) => (
                  <Radio key={option.id} value={option.id}>
                    <Radio.Content className="flex w-full flex-row-reverse justify-between gap-3 rounded-xl px-4 py-2 text-[#18181B] hover:bg-(--dash-track)">
                      <Radio.Control>
                        <Radio.Indicator />
                      </Radio.Control>
                      {option.label}
                    </Radio.Content>
                  </Radio>
                ))}
              </RadioGroup>
            ) : (
              columnOptions.map((column) => (
                <Checkbox
                  key={column.index}
                  aria-label={column.label}
                  className="w-full rounded-xl px-3 py-1.5 hover:bg-(--dash-track)"
                  isDisabled={
                    !hiddenColumns.has(column.index) &&
                    hiddenColumns.size >= columnOptions.length - 1
                  }
                  isSelected={!hiddenColumns.has(column.index)}
                  onChange={() => onToggleColumn(column.index)}
                >
                  <Checkbox.Content>
                    <Checkbox.Control className="size-4 rounded-[4px] bg-(--dash-checkbox-idle)">
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    <span className="text-[13px] text-[#18181B]">{column.label}</span>
                  </Checkbox.Content>
                </Checkbox>
              ))
            )}
          </Popover.Dialog>
        </Popover.Content>
      </Popover>

      <Popover
        isOpen={openMenu === "filter"}
        onOpenChange={(isOpen) => setOpenMenu(isOpen ? "filter" : null)}
      >
        <Button
          ref={filterRef}
          aria-expanded={openMenu === "filter"}
          aria-label="فیلتر جدول"
          className={cn(
            triggerClassName,
            isFilterActive && isPanelFilter && "!bg-(--dash-action) !text-white",
          )}
          isDisabled={isDisabled}
          type="button"
          onPress={() => {
            if (openMenu !== "filter") setFilterOpenCount((count) => count + 1);
            toggle("filter");
          }}
        >
          <span
            className={cn(
              "flex size-5 items-center justify-center",
              isFilterActive && isPanelFilter ? "text-white" : "text-[#18181B]",
            )}
          >
            <FunnelIcon className="size-4" />
          </span>
          {filterLabel}
          {isPanelFilter && activeFilterCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-white pt-0.5 text-xs font-bold text-(--dash-action)">
              {activeFilterCount}
            </span>
          )}
          <AltArrowDownIcon
            className={cn(
              "size-4",
              isFilterActive && isPanelFilter ? "text-white" : "text-[#18181B]",
              openMenu === "filter" && "rotate-180",
            )}
          />
        </Button>
        {isPanelFilter ? (
          <Popover.Content
            className="max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl! border border-[#ECECEF] bg-white! p-0 shadow-(--box-shadow)"
            offset={8}
            placement="bottom start"
            shouldFlip
            triggerRef={filterRef}
          >
            <Popover.Dialog className="p-0 outline-none">
              <TableFilterPanel
                key={filterOpenCount}
                fields={filterFields ?? []}
                values={filterValues ?? {}}
                onApply={(next) => {
                  onApplyFilters?.(next);
                  setOpenMenu(null);
                }}
                onClear={() => {
                  onClearFilters?.();
                  setOpenMenu(null);
                }}
              />
            </Popover.Dialog>
          </Popover.Content>
        ) : (
          <Popover.Content
            className="w-[220px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl! bg-[#F8F8F8]! shadow-(--box-shadow)"
            offset={8}
            placement="bottom start"
            shouldFlip
            triggerRef={filterRef}
          >
            <Popover.Dialog className="px-2 py-3 outline-none">
              <RadioGroup
                aria-label="فیلتر جدول"
                className="flex flex-col gap-0 [&_[data-slot=radio]]:mt-0!"
                value={filter}
                onChange={(id) => {
                  onFilterChange?.(id as string);
                  setOpenMenu(null);
                }}
              >
                {filterOptions.map((option) => (
                  <Radio key={option.id} value={option.id}>
                    <Radio.Content className="flex w-full flex-row-reverse justify-between gap-3 rounded-xl px-4 py-2 text-[#18181B] hover:bg-(--dash-track)">
                      <Radio.Control>
                        <Radio.Indicator />
                      </Radio.Control>
                      {option.label}
                    </Radio.Content>
                  </Radio>
                ))}
              </RadioGroup>
            </Popover.Dialog>
          </Popover.Content>
        )}
      </Popover>

      <Button
        aria-label="دانلود خروجی اکسل"
        className="flex size-9 min-w-0 shrink-0 items-center justify-center rounded-full bg-(--dash-action) p-0 text-white disabled:cursor-not-allowed disabled:!opacity-30"
        isDisabled={isDownloading || !onDownload}
        type="button"
        onPress={onDownload}
      >
        <DownloadIcon className="size-4" />
      </Button>
    </>
  );
}
