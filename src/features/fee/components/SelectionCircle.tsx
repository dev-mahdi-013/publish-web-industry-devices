import { Checkbox } from "@heroui/react";

type SelectionCircleProps = {
  isSelected: boolean;
  label: string;
  onChange: (isSelected: boolean) => void;
  /** Shows the dash when only some of the rows are selected (the select-all box of the header). */
  isIndeterminate?: boolean;
};

/** The row checkbox of the bills table, built on the HeroUI checkbox like the table selection example. */
export function SelectionCircle({
  isSelected,
  label,
  onChange,
  isIndeterminate = false,
}: SelectionCircleProps) {
  return (
    <Checkbox
      aria-label={label}
      className="group"
      isIndeterminate={isIndeterminate}
      isSelected={isSelected}
      // The table row gives the cell a `selection` slot; the bills table keeps its own selection state,
      // so the context is ignored instead of disabling the checkbox.
      slot={null}
      onChange={onChange}
    >
      <Checkbox.Content>
        <Checkbox.Control className="size-4 rounded-[4px] border-(--dash-checkbox-border) bg-(--dash-checkbox) [&_svg]:size-2.5 [&_svg]:text-(--dash-ink) group-data-[selected=true]:border-(--dash-action) group-data-[selected=true]:bg-(--dash-action)! group-data-[selected=true]:[&_svg]:text-white group-data-[indeterminate=true]:border-(--dash-action) group-data-[indeterminate=true]:bg-(--dash-action)! group-data-[indeterminate=true]:[&_svg]:text-white">
          <Checkbox.Indicator />
        </Checkbox.Control>
      </Checkbox.Content>
    </Checkbox>
  );
}
