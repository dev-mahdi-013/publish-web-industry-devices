import { StatusChip } from "@/shared/components/StatusChip";
import { exitBillStatusOf } from "../data";

/** Reusable «وضعیت قبض خروج» badge: derives the status from the bill's created and accepted dates. */
export function ExitBillStatusChip({
  createdDate,
  acceptedDate,
  className,
}: {
  createdDate?: number;
  acceptedDate?: number;
  className?: string;
}) {
  const status = exitBillStatusOf(createdDate, acceptedDate);
  return (
    <StatusChip className={className} tone={status.tone}>
      {status.label}
    </StatusChip>
  );
}
