import type { ReactNode } from "react";
import { StatusChip } from "@/shared/components/StatusChip";
import { cn } from "@/lib/cn";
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

const timelineStatusColors: Record<LetterStatus, string> = {
  draft: "#BDBDBD",
  waiting: "#F5821F",
  submitted: "#22B573",
  underReview: "#F5821F",
  cancellationRequested: "#F5821F",
  cancelled: "#FA5252",
  archived: "#22B573",
};

function TintChip({ color, className, children }: { color: string; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full border text-micro font-bold whitespace-nowrap",
        className,
      )}
      style={{ backgroundColor: `${color}1A`, borderColor: color, color }}
    >
      {children}
    </span>
  );
}

export function LetterTimelineStatusChip({ status, className }: { status: LetterStatus; className?: string }) {
  return (
    <TintChip color={timelineStatusColors[status]} className={className}>
      {letterStatusStyles[status].label}
    </TintChip>
  );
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

const timelineClassificationColors: Record<LetterClassification, string> = {
  public: "#22B573",
  secret: "#FA5252",
};

/** «طبقه بندی» pill with the same look as the status chip. */
export function LetterTimelineClassificationChip({ classification, className }: { classification: LetterClassification; className?: string }) {
  return (
    <TintChip color={timelineClassificationColors[classification]} className={className}>
      {letterClassificationStyles[classification].label}
    </TintChip>
  );
}
