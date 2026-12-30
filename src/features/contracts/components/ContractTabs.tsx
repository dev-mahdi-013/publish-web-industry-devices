import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { contractTabs, type ContractTabId } from "../data";

type ContractTabsProps = {
  items?: readonly { id: ContractTabId; label: string }[];
  value: ContractTabId;
  onChange: (tab: ContractTabId) => void;
};

/** The report switcher that sits between the contract header and its table. */
export function ContractTabs({ items = contractTabs, value, onChange }: ContractTabsProps) {
  return (
    <SegmentedTabs
      items={items}
      value={value}
      onChange={onChange}
    />
  );
}
