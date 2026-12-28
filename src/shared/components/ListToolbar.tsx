import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { DownloadIcon } from "@solar-icons/react/linear/download";
import { ListVerticalIcon } from "@solar-icons/react/linear/list-vertical";
import { Button, Popover, Radio, RadioGroup } from "@heroui/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { OpaqueBackdrop } from "@/shared/components/OpaqueBackdrop";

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
  "flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-(--dash-field-soft) ps-2 pe-4 text-sm whitespace-nowrap text-[#18181B]";

type Option = { id: string; label: string };

type ListToolbarProps = {
  sortOptions: readonly Option[];
  sort: string;
  onSortChange: (sort: string) => void;
  filterOptions: readonly Option[];
  filter: string;
  onFilterChange: (filter: string) => void;
  onDownload: () => void;
  isDownloading?: boolean;
};

/** List controls: API sort orders and the filter of the shown list. */
export function ListToolbar({
  sortOptions,
  sort,
  onSortChange,
  filterOptions,
  filter,
  onFilterChange,
  onDownload,
  isDownloading = false,
}: ListToolbarProps) {
  const [openMenu, setOpenMenu] = useState<"filter" | "sort" | null>(null);
  const sortRef = useRef<HTMLButtonElement>(null);
  const filterRef = useRef<HTMLButtonElement>(null);

  const toggle = (menu: "filter" | "sort") => setOpenMenu(openMenu === menu ? null : menu);
  const activeFilter = filterOptions.find((option) => option.id === filter);
  const filterLabel = filter !== "all" && activeFilter ? activeFilter.label : "فیلتر جدول";
  const activeSort = sortOptions.find((option) => option.id === sort);
  const sortLabel = activeSort ? activeSort.label : "ترتیب بندی";

  return (
    <>
      <OpaqueBackdrop isOpen={openMenu !== null} />

      <Popover
        isOpen={openMenu === "sort"}
        onOpenChange={(isOpen) => setOpenMenu(isOpen ? "sort" : null)}
      >
        <Button
          ref={sortRef}
          aria-expanded={openMenu === "sort"}
          aria-label="ترتیب بندی"
          className={triggerClassName}
          type="button"
          onPress={() => toggle("sort")}
        >
          <span className="flex size-5 items-center justify-center text-[#18181B]">
            <ListVerticalIcon className="size-4" />
          </span>
          {sortLabel}
          <AltArrowDownIcon
            className={cn("size-4 text-[#18181B]", openMenu === "sort" && "rotate-180")}
          />
        </Button>
        <Popover.Content
          className="w-[220px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl! bg-[#F8F8F8]! shadow-(--box-shadow)"
          offset={8}
          placement="bottom start"
          shouldFlip
          triggerRef={sortRef}
        >
          <Popover.Dialog className="px-2 py-3 outline-none">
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
          className={triggerClassName}
          type="button"
          onPress={() => toggle("filter")}
        >
          <span className="flex size-5 items-center justify-center text-[#18181B]">
            <FunnelIcon className="size-4" />
          </span>
          {filterLabel}
          <AltArrowDownIcon
            className={cn("size-4 text-[#18181B]", openMenu === "filter" && "rotate-180")}
          />
        </Button>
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
                onFilterChange(id as string);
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
      </Popover>

      <Button
        aria-label="دانلود خروجی اکسل"
        className="flex size-9 min-w-0 shrink-0 items-center justify-center rounded-full bg-(--dash-action) p-0 text-white disabled:cursor-not-allowed disabled:opacity-50"
        isDisabled={isDownloading}
        type="button"
        onPress={onDownload}
      >
        <DownloadIcon className="size-4" />
      </Button>
    </>
  );
}
