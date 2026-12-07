import { Tabs } from "@heroui/react";
import { cn } from "@/lib/cn";

type SegmentedTab<T extends string> = {
  id: T;
  label: string;
};

type SegmentedTabsProps<T extends string> = {
  items: readonly SegmentedTab<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** Rounded segmented switcher used by the contract reports and the HR roles, built on the HeroUI tabs. */
export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: SegmentedTabsProps<T>) {
  return (
    <Tabs
      className={cn("w-full", className)}
      selectedKey={value}
      onSelectionChange={(key) => onChange(key as T)}
    >
      <Tabs.ListContainer>
        <Tabs.List className="scrollbar-none flex w-full gap-1 overflow-x-auto rounded-full bg-(--dash-tab-track) p-1.5">
          {items.map((item) => (
            <Tabs.Tab
              key={item.id}
              className="h-auto min-w-fit flex-1 shrink-0 rounded-full px-4 py-2.5 text-label whitespace-nowrap text-(--dash-tab-text) data-[selected]:font-bold data-[selected]:text-(--dash-ink)"
              id={item.id}
            >
              <Tabs.Indicator />
              {item.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
    </Tabs>
  );
}
