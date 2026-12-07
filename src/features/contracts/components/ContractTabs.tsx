import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { contractTabs, type ContractTabId } from "../data";

type ContractTabsProps = {
  value: ContractTabId;
  onChange: (tab: ContractTabId) => void;
};

/** The report switcher that sits between the contract header and its table. */
export function ContractTabs({ value, onChange }: ContractTabsProps) {
  return (
    <SegmentedTabs
      items={contractTabs}
      value={value}
      onChange={onChange}
    />
  );
}
