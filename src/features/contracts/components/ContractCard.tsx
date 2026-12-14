import informationIconUrl from "@/assets/images/icons/information.svg";
import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { useNow } from "@/shared/hooks/useNow";
import { formatDuration, formatRemaining, type Contract } from "../data";
import { ContractBalance } from "./ContractBalance";
import { ContractChip } from "./ContractChip";

type ContractCardProps = {
  contract: Contract;
  onOpen: () => void;
};

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="shrink-0 text-caption text-(--dash-muted)">{label}</span>
      <span className="min-w-0 text-start text-label text-foreground">{value}</span>
    </div>
  );
}

/** The stacked card a contract turns into on small screens. */
export function ContractCard({ contract, onOpen }: ContractCardProps) {
  const now = useNow();
  const remaining = formatRemaining(contract.limitEndsAt, now, "   |   ");
  const accessLabel = remaining ?? "ندارد";
  const accessTone = remaining ? "danger" : "success";
  const age =
    contract.balance !== null && contract.balance < 0 && contract.debtSince
      ? formatDuration(now - contract.debtSince)
      : contract.balanceAge;

  return (
    <article className="rounded-[20px] border border-(--dash-border) bg-white p-4">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3 border-b border-(--dash-border) pb-2.5">
          <span className="text-caption text-(--dash-muted)">موجودی حساب</span>
          <ContractBalance age={age} amount={contract.balance} />
        </div>
        <Field label="کد تفصیلی" value={contract.code} />
        <Field label="متراژ" value={`${contract.area.toLocaleString("en-US")} متر`} />
        <Field label="مالک" value={contract.owner} />
        <Field label="تعداد اشتراک" value={contract.shares} />
        <Field
          label="محدودیت دسترسی"
          value={<ContractChip tone={accessTone}>{accessLabel}</ContractChip>}
        />
      </div>

      <Button
        className="mt-4 h-9 w-full gap-1.5 rounded-full text-[13px]"
        fullWidth
        variant="primary"
        onPress={onOpen}
      >
        <img alt="" aria-hidden className="size-4" src={informationIconUrl} />
        <span className="mt-1 text-[15px]">اطلاعات</span>
      </Button>
    </article>
  );
}
