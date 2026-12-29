import { Button } from "@heroui/react";
import type { KeyboardEvent, Ref } from "react";
import { cn } from "@/lib/cn";
import type { FormulaOutput } from "../evaluate";
import { FormulaCanvas, tokenize } from "./FormulaPreview";

export function FormulaCard({
  title,
  source,
  cursor,
  expanded,
  readOnly,
  isActive,
  valid,
  error,
  result,
  outputs,
  lockedBy,
  onFocus,
  onToggleExpanded,
  onClear,
  onKeyDown,
  onCursor,
  inputRef,
}: {
  title: string;
  source: string;
  cursor: number | null;
  expanded: boolean;
  readOnly: boolean;
  isActive: boolean;
  valid?: true;
  error?: string;
  result?: number;
  /** Named values produced by the formula; replaces the generic result line. */
  outputs?: FormulaOutput[];
  /** Title of the earlier formula that has to be valid before this one is enabled. */
  lockedBy?: string;
  onFocus: () => void;
  onToggleExpanded: () => void;
  onClear: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onCursor: (index: number) => void;
  inputRef?: Ref<HTMLDivElement>;
}) {
  const locked = lockedBy !== undefined;
  const format = (value: number) => (Number.isFinite(value) ? value.toLocaleString("fa-IR") : "—");

  return (
    <article
      aria-disabled={locked}
      className={cn(
        "flex flex-col gap-3 rounded-[16px] border bg-white p-4 shadow-[0_2px_14px_rgba(30,25,60,0.035)] transition-colors",
        isActive ? "border-[#E5DDFB]" : "border-[#F1F0F5]",
        locked && "pointer-events-none opacity-50",
      )}
      onFocus={locked ? undefined : onFocus}
      onClick={locked ? undefined : onFocus}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F2F7] pb-3">
        <h2 className="text-[13px] font-bold text-[#292638]">{title}</h2>
        <div className="flex shrink-0 gap-1.5 text-[10px]">
          <Button
            className="h-auto min-w-0 rounded-full text-[10px] bg-[#EAF4FF] px-3 py-1.5 font-medium text-[#2F80ED] hover:bg-[#DDEBFF]"
            isDisabled={locked}
            variant="ghost"
            onPress={onToggleExpanded}
          >
            {expanded ? "نمای فشرده" : "نمای گسترده"}
          </Button>
          <Button
            className="h-auto min-w-0 rounded-full text-[10px] bg-[#FFF1F0] px-3 py-1.5 font-medium text-[#EF4444] hover:bg-[#FFE4E2]"
            isDisabled={readOnly || locked}
            variant="ghost"
            onPress={onClear}
          >
            پاک کردن
          </Button>
        </div>
      </header>
      <div
        className="flex min-w-0 items-start gap-2.5 rounded-[12px] border border-[#ECECEF] bg-white p-2.5 transition-colors focus-within:border-[#C0B8FF]"
        dir="ltr"
      >
        <span className="pt-1 text-[15px] font-semibold text-[#6155E8]">fx</span>
        <div
          ref={inputRef}
          aria-label={title}
          className="min-h-[74px] min-w-0 flex-1 outline-none"
          role="textbox"
          tabIndex={locked ? -1 : 0}
          onKeyDown={locked ? undefined : onKeyDown}
        >
          <FormulaCanvas
            cursor={readOnly || locked ? null : isActive ? cursor : null}
            expanded={expanded}
            tokens={tokenize(source)}
            onCursor={locked ? () => {} : onCursor}
          />
        </div>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F4F2F7] pt-3 text-[10px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {valid && (
            <span className="rounded-full bg-[#F8F8F8] px-3 py-1 font-medium text-[#2D7A42]">
              ✓ فرمول معتبر است
            </span>
          )}
          {error && (
            <span className="rounded-full bg-[#F8F8F8] px-3 py-1 font-medium text-[#A43532]">
              × فرمول نامعتبر است
            </span>
          )}
          {error && <span className="text-[10px] text-[#A1A1AA]">{error}</span>}
          {locked && <span className="text-[#A1A1AA]">ابتدا فرمول «{lockedBy}» را معتبر کنید</span>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {(outputs ?? (result !== undefined ? [{ label: "نتیجه محاسبه", value: result }] : [])).map(
            (item) => (
              <span key={item.label} className="text-[#71717A]">
                {item.label}:{" "}
                <b className="text-[12px] text-[#292638]">{format(item.value)}</b>
              </span>
            ),
          )}
        </div>
      </footer>
    </article>
  );
}
