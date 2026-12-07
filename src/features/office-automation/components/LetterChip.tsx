import { StatusChip } from "@/shared/components/StatusChip";
import {
  letterClassificationStyles,
  letterPriorityStyles,
  letterStatusStyles,
  type LetterClassification,
  type LetterPriority,
  type LetterStatus,
} from "../data";

/** «وضعیت» pill of a letter row. */
export function LetterStatusChip({ status, className }: { status: LetterStatus; className?: string }) {
  const style = letterStatusStyles[status];

  return <StatusChip tone={style.tone} className={className}>{style.label}</StatusChip>;
}

/** «اولویت» pill of a letter row. */
export function PriorityChip({ priority, className }: { priority: LetterPriority; className?: string }) {
  const style = letterPriorityStyles[priority];

  return <StatusChip tone={style.tone} className={className}>{style.label}</StatusChip>;
}

/** «طبقه بندی» pill of a letter row. */
export function ClassificationChip({ classification, className }: { classification: LetterClassification; className?: string }) {
  const style = letterClassificationStyles[classification];

  return <StatusChip tone={style.tone} className={className}>{style.label}</StatusChip>;
}
