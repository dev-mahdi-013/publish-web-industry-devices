import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { Dropdown, Radio, RadioGroup } from "@heroui/react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { OpaqueBackdrop } from "./OpaqueBackdrop";

export type SelectFieldOption = {
  value: string;
  label: string;
};

type SelectFieldProps = {
  /** Accessible name of the control, also used as the menu label. */
  label: string;
  value: string;
  options: SelectFieldOption[];
  onChange: (value: string) => void;
  className?: string;
  triggerClassName?: string;
  popoverClassName?: string;
  menuClassName?: string;
  showBackdrop?: boolean;
  isDisabled?: boolean;
};

/** The option rows of a select; shared by `SelectField` and the searchable combobox. */
export function SelectMenu({
  label,
  value,
  options,
  onChange,
  menuClassName,
  optionClassName,
}: {
  label: string;
  value: string;
  options: SelectFieldOption[];
  onChange: (value: string) => void;
  menuClassName?: string;
  optionClassName?: string;
}) {
  return (
    <RadioGroup
      aria-label={label}
      className={cn("flex flex-col gap-0 [&_[data-slot=radio]]:!mt-0", menuClassName)}
      value={value}
      onChange={(next) => {
        if (next !== value) onChange(next);
      }}
    >
      {options.map((option) => (
        <Radio key={option.value} value={option.value}>
          <Radio.Content
            className={cn(
              "flex w-full flex-row-reverse justify-between gap-3 rounded-xl px-4 py-2 text-[#18181B] hover:bg-(--dash-track)",
              optionClassName,
            )}
          >
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            <span className="truncate text-start" dir="auto">
              {option.label}
            </span>
          </Radio.Content>
        </Radio>
      ))}
    </RadioGroup>
  );
}

/** A dropdown styled like the muted form fields, for one-of-many values picked inside a form. */
export function SelectField({
  label,
  value,
  options,
  onChange,
  className,
  triggerClassName,
  popoverClassName,
  menuClassName,
  showBackdrop = false,
  isDisabled,
}: SelectFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <>
      <OpaqueBackdrop isOpen={showBackdrop && isOpen} />
      <Dropdown isOpen={isOpen} onOpenChange={setIsOpen}>
      <Dropdown.Trigger
        aria-label={label}
        className={cn(
          "flex h-10 w-full items-center gap-2 rounded-xl bg-(--field-muted) px-3 text-sm",
          className,
          triggerClassName,
        )}
        isDisabled={isDisabled}
      >
        <span className="truncate text-foreground">{selected?.label ?? label}</span>
        <AltArrowDownIcon className="ms-auto size-4 shrink-0 text-muted" />
      </Dropdown.Trigger>
      <Dropdown.Popover
        className={cn(
          "max-h-80 w-(--trigger-width) overflow-hidden !rounded-2xl !bg-[#F8F8F8] px-2 py-3 shadow-(--box-shadow)",
          popoverClassName,
        )}
        offset={8}
        placement="bottom"
      >
        <RadioGroup
          aria-label={label}
          className={cn(
            "-me-2 flex max-h-72 flex-col gap-0 overflow-y-auto [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[2px] [&_[data-slot=radio]]:!mt-0",
            menuClassName,
          )}
          value={value}
          onChange={(next) => {
            if (next !== value) onChange(next);
            setIsOpen(false);
          }}
        >
          {options.map((option) => (
            <Radio key={option.value} value={option.value}>
              <Radio.Content className="flex w-full flex-row-reverse justify-between gap-3 rounded-xl px-4 py-2 text-[#18181B] hover:bg-(--dash-track)">
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <span className="text-start leading-5" dir="auto">
                  {option.label}
                </span>
              </Radio.Content>
            </Radio>
          ))}
        </RadioGroup>
      </Dropdown.Popover>
      </Dropdown>
    </>
  );
}
