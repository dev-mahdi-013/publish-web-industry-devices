import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { Popover, Radio, RadioGroup } from "@heroui/react";
import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { OpaqueBackdrop } from "@/shared/components/OpaqueBackdrop";

export type StatusOption = { id: string; label: string };

type StatusFilterMenuProps = {
  options: readonly StatusOption[];
  value: string;
  onChange: (id: string) => void;
  /** Accessible name of the trigger; the pill itself shows the picked option. */
  label?: string;
  /** Icon shown inside the round badge instead of the chevron. */
  icon?: ReactNode;
  /** Extra classes of the trigger, e.g. the full width of the mobile toolbar. */
  className?: string;
  /** Keeps the pill on screen but not usable, e.g. for a tab that has no filters. */
  isDisabled?: boolean;
};

/** The pill of a dashboard toolbar: opens the radio list of its options on click. */
export function StatusFilterMenu({
  options,
  value,
  onChange,
  label = "وضعیت",
  icon,
  className,
  isDisabled = false,
}: StatusFilterMenuProps) {
  const [isOpen, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const current = options.find((option) => option.id === value);

  return (
    <>
      <OpaqueBackdrop isOpen={isOpen} />
      <Popover isOpen={isOpen} onOpenChange={setOpen}>
        <button
          ref={triggerRef}
          aria-expanded={isOpen}
          aria-label={label}
          className={cn(
            "flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-(--dash-field-soft) ps-2 pe-4 text-xs whitespace-nowrap text-(--dash-muted)",
            // A disabled pill lets the click through, so nothing under it is blocked.
            isDisabled && "pointer-events-none cursor-not-allowed opacity-50",
            className,
          )}
          disabled={isDisabled}
          type="button"
          onClick={() => setOpen(!isOpen)}
        >
          <span className="flex size-5 items-center justify-center text-(--dash-muted)">
            {icon ?? (
              <AltArrowDownIcon className={cn("size-3 text-(--dash-muted)", isOpen && "rotate-180")} />
            )}
          </span>
          {current?.label ?? label}
        </button>

        <Popover.Content
          className="w-[220px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl! bg-[#F8F8F8]! shadow-(--box-shadow)"
          offset={8}
          placement="bottom start"
          shouldFlip
          triggerRef={triggerRef}
        >
          <Popover.Dialog className="px-2 py-3 outline-none">
            <RadioGroup
              aria-label={label}
              className="flex flex-col gap-0 [&_[data-slot=radio]]:mt-0!"
              value={current?.id}
              onChange={(id) => {
                onChange(id);
                setOpen(false);
              }}
            >
              {options.map((option) => (
                <Radio key={option.id} value={option.id}>
                  <Radio.Content className="flex w-full flex-row-reverse justify-between gap-3 rounded-xl px-4 py-2 text-[#18181B] hover:bg-(--dash-track)">
                    <Radio.Control>
                      <Radio.Indicator />
                    </Radio.Control>
                    {option.label}
                  </Radio.Content>
                </Radio>
              ))}
            </RadioGroup>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </>
  );
}
