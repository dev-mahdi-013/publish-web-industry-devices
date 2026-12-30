import { cn } from "@/lib/cn";
import { ListToolbar } from "./ListToolbar";
import { SearchField } from "./SearchField";
import type { TableFilterField } from "./TableFilterPanel";

type ListOption = { id: string; label: string };

type ListControlsProps = {
  className?: string;
  filter?: string;
  filterOptions?: readonly ListOption[];
  onFilterChange?: (filter: string) => void;
  filterFields?: readonly TableFilterField[];
  filterValues?: Record<string, string>;
  onApplyFilters?: (values: Record<string, string>) => void;
  onClearFilters?: () => void;
  sort: string;
  sortOptions: readonly ListOption[];
  onSortChange: (sort: string) => void;
  onDownload: () => void;
  isDownloading?: boolean;
  query: string;
  onQueryChange: (query: string) => void;
  searchPlaceholder?: string;
  searchClassName?: string;
};

/** Search box with the download, filter and sort buttons of a list. */
export function ListControls({
  className,
  filter,
  filterOptions,
  onFilterChange,
  filterFields,
  filterValues,
  onApplyFilters,
  onClearFilters,
  sort,
  sortOptions,
  onSortChange,
  onDownload,
  isDownloading = false,
  query,
  onQueryChange,
  searchPlaceholder = "جست و جو",
  searchClassName = "w-full xl:w-[240px] 2xl:w-[300px]",
}: ListControlsProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 xl:flex-row xl:flex-wrap xl:items-center xl:justify-end",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <ListToolbar
          filter={filter}
          filterFields={filterFields}
          filterOptions={filterOptions}
          filterValues={filterValues}
          isDownloading={isDownloading}
          onApplyFilters={onApplyFilters}
          onClearFilters={onClearFilters}
          onDownload={onDownload}
          onFilterChange={onFilterChange}
          onSortChange={onSortChange}
          sort={sort}
          sortOptions={sortOptions}
        />
      </div>
      <SearchField
        className={searchClassName}
        isCompactText
        isSoft
        placeholder={searchPlaceholder}
        value={query}
        onChange={onQueryChange}
      />
    </div>
  );
}
