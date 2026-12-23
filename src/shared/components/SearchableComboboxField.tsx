import { CloseIcon } from "@solar-icons/react/linear/close";
import { Button, Input, Spinner } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { SelectMenu, type SelectFieldOption } from "./SelectField";
import type { SearchableSelectSearch } from "./SearchableSelectField";

type SearchableComboboxFieldProps = {
  /** Accessible name of the control. */
  label: string;
  value: string;
  options: SelectFieldOption[];
  onChange: (value: string) => void;
  /** Backend search: each typed query is sent through `onQueryChange`. */
  search?: SearchableSelectSearch;
  isDisabled?: boolean;
  className?: string;
  triggerClassName?: string;
  /** Classes for the dropdown list and for each option row. */
  menuClassName?: string;
  optionClassName?: string;
  /** Classes for the text input inside the field. */
  inputClassName?: string;
  placeholder?: string;
};

/** Text input with a dropdown of options; typing searches and the rows show below the field. */
export function SearchableComboboxField({
  label,
  value,
  options,
  onChange,
  search,
  isDisabled = false,
  className,
  triggerClassName,
  menuClassName,
  optionClassName,
  inputClassName,
  placeholder,
}: SearchableComboboxFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = options.find((option) => option.value === value);
  const inputValue = query || selected?.label || "";

  // Show the start of the picked label: LTR labels get the ellipsis on the right, RTL labels on the left.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const firstStrong = input.value.match(/[A-Za-z\u0600-\u06FF]/)?.[0] ?? "";
    const isRtl = /[\u0600-\u06FF]/.test(firstStrong);
    input.scrollLeft = isRtl ? input.scrollWidth : 0;
  }, [value, isOpen]);

  // A click outside the field closes the list.
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    setQuery("");
    search?.onQueryChange("");
  };

  const clear = () => {
    if (value) onChange("");
    close();
  };

  const pick = (option: SelectFieldOption) => {
    onChange(option.value);
    close();
    inputRef.current?.blur();
  };

  const showList = isOpen && (query.trim().length > 0 || options.length > 0);

  return (
    <div ref={rootRef} className={cn("relative min-w-0 flex-1", className)}>
      <div
        className={cn(
          "flex h-9 w-full items-center gap-1 rounded-xl bg-(--field-muted) px-3 text-sm shadow-none",
          triggerClassName,
        )}
        onClick={() => {
          if (isDisabled || isOpen) return;
          setIsOpen(true);
          setQuery("");
        }}
      >
        <Input
          aria-label={label}
          autoComplete="off"
          dir="auto"
          ref={inputRef}
          className={cn("h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-start text-sm shadow-none outline-none focus:!ring-0 focus-visible:!ring-0 data-[focused=true]:!ring-0 data-[focused=true]:!shadow-none", inputClassName)}
          disabled={isDisabled}
          placeholder={placeholder ?? label}
          value={inputValue}
          onChange={(event) => {
            let next = event.target.value;
            // The shown label is not part of the typed query, so it is dropped on the first keystroke.
            if (!query && selected && next.startsWith(selected.label)) {
              next = next.slice(selected.label.length);
            }
            // An emptied field clears the picked value too.
            if (!next) {
              clear();
              return;
            }
            setQuery(next);
            setIsOpen(true);
            search?.onQueryChange(next);
          }}
          onFocus={() => {
            if (isDisabled || isOpen) return;
            setIsOpen(true);
            setQuery("");
          }}
        />
        {(value || query) && !isDisabled && (
          <Button
            aria-label="پاک کردن"
            className="flex size-4 min-w-0 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent p-0 text-muted shadow-none hover:bg-transparent"
            isIconOnly
            variant="ghost"
            onClick={(event) => event.stopPropagation()}
            onPress={() => clear()}
          >
            <CloseIcon className="size-3.5" />
          </Button>
        )}
      </div>

      {showList && (
        <div className="absolute inset-x-0 top-full z-[var(--z-index-overlay)] mt-2 max-h-80 overflow-y-auto !rounded-2xl !bg-[#F8F8F8] px-2 py-3 shadow-(--box-shadow) [scrollbar-width:auto] [&::-webkit-scrollbar]:h-[2px] [&::-webkit-scrollbar]:w-[2px]">
          {search?.isSearching && options.length === 0 ? (
            <div className="flex justify-center py-2">
              <Spinner size="sm" />
            </div>
          ) : options.length === 0 ? (
            <p className="py-2 text-center text-xs text-muted">
              {search?.errorMessage ?? search?.emptyMessage ?? "نتیجه‌ای پیدا نشد"}
            </p>
          ) : (
            <SelectMenu
              label={label}
              options={options}
              value={value}
              menuClassName={menuClassName}
              optionClassName={optionClassName}
              onChange={(next) => {
                const option = options.find((item) => item.value === next);
                if (option) pick(option);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
