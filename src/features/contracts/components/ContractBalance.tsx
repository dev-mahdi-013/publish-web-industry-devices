import { cn } from "@/lib/cn";
import { formatAmount } from "../data";

type ContractBalanceProps = {
  amount: number | null;
  /** Age of the debt, shown under a negative balance. */
  age?: string;
  size?: "sm" | "lg";
  /** Horizontal alignment of the value inside its cell. */
  align?: "start" | "center";
};

/** The signed account balance, red when the contract owes money. */
export function ContractBalance({ amount, age, size = "sm", align = "center" }: ContractBalanceProps) {
  if (amount === null) {
    return <span className="text-xs font-medium text-[#8E8E93]">بدون موجودی</span>;

  }

  const isNegative = amount < 0;
  const value = isNegative ? `- ${formatAmount(amount)}` : `+ ${formatAmount(amount)}`;

  return (
    <span
      className={cn(
        "flex flex-col gap-1",
        align === "start" ? "items-start" : "items-center",
        size === "lg" ? "text-figure" : "text-note",
      )}
    >
      <span
        className={cn(
          "whitespace-nowrap font-bold",
          isNegative ? "text-(--dash-danger-strong)" : "text-(--dash-success)",
        )}
      >
        <span dir="ltr">{value}</span>{" "}
        <span className={cn("font-medium", size === "lg" ? "text-body" : "text-caption")}>ریال</span>
      </span>
      {age ? <span className="text-xs leading-4 font-bold text-(--dash-danger-strong)">{age}</span> : null}
    </span>
  );
}
