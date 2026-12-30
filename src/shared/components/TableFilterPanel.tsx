import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { Button, Checkbox, Dropdown, Radio, RadioGroup } from "@heroui/react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { JalaliDateField } from "@/shared/components/JalaliDateField";

export type TableFilterOption = { id: string; label: string };

export type TableFilterField = {
  id: string;
  label: string;
  type?: "select" | "date";
  options?: readonly TableFilterOption[];
  /** Always selected and cannot be unchecked; a value is always present. */
  required?: boolean;
};

type TableFilterPanelProps = {
  fields: readonly TableFilterField[];
  values: Record<string, string>;
  onApply: (values: Record<string, string>) => void;
  onClear: () => void;
};

function FilterSelect({
  label,
  value,
  options,
  isDisabled,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly TableFilterOption[];
  isDisabled: boolean;
  onChange: (value: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = options.find((option) => option.id === value);

  return (
    <Dropdown isOpen={isOpen} onOpenChange={setIsOpen}>
      <Dropdown.Trigger
        aria-label={label}
        className={cn(
          "flex h-9 w-full cursor-pointer items-center gap-2 rounded-[10px] border border-[#ECECEF] px-3 text-xs data-[disabled=true]:cursor-not-allowed data-[disabled=true]:!opacity-100",
          isDisabled
            ? "bg-[#F8F8F8] text-(--dash-muted)"
            : "bg-[#F5F5F5] text-(--dash-ink)",
        )}
        isDisabled={isDisabled}
      >
        <span className="truncate">{selected?.label ?? options[0]?.label}</span>
        <AltArrowDownIcon
          className={cn(
            "ms-auto size-3.5 shrink-0",
            isDisabled ? "text-(--dash-muted)" : "text-(--dash-ink)",
          )}
        />
      </Dropdown.Trigger>
      <Dropdown.Popover
        className="max-h-[280px] w-(--trigger-width) overflow-y-auto rounded-2xl! bg-[#F8F8F8] px-2 py-2 shadow-(--box-shadow)"
        offset={6}
        placement="bottom"
      >
        <RadioGroup
          aria-label={label}
          className="flex flex-col gap-0 [&_[data-slot=radio]]:!mt-0"
          value={value}
          onChange={(next) => {
            if (next !== value) {
              onChange(next as string);
              setIsOpen(false);
            }
          }}
        >
          {options.map((option) => (
            <Radio key={option.id} value={option.id}>
              <Radio.Content className="flex w-full flex-row-reverse justify-between gap-3 rounded-xl px-3 py-2 text-[#18181B] hover:bg-(--dash-track)">
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <span className="text-start text-xs">{option.label}</span>
              </Radio.Content>
            </Radio>
          ))}
        </RadioGroup>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function FilterDateRange({
  label,
  value,
  isDisabled,
  onChange,
}: {
  label: string;
  value: string;
  isDisabled: boolean;
  onChange: (value: string) => void;
}) {
  const [from = "", to = ""] = value.split("|");
  const update = (nextFrom: string, nextTo: string) => {
    onChange(nextFrom || nextTo ? `${nextFrom}|${nextTo}` : "");
  };

  return (
    <div className="flex w-full items-center gap-2 pb-3">
      <JalaliDateField
        className={cn(
          "h-9 flex-1 rounded-[10px] border px-3 text-xs",
          isDisabled
            ? "border-[#ECECEF] !bg-[#F8F8F8]"
            : "!border-[#ECECEF] !bg-[#F5F5F5] text-(--dash-ink)",
        )}
        isDisabled={isDisabled}
        label={`از ${label}`}
        placeholder="از تاریخ"
        showCalendarIcon
        value={from}
        onChange={(next) => update(next, to)}
      />
      <JalaliDateField
        className={cn(
          "h-9 flex-1 rounded-[10px] border px-3 text-xs",
          isDisabled
            ? "border-[#ECECEF] !bg-[#F8F8F8]"
            : "!border-[#ECECEF] !bg-[#F5F5F5] text-(--dash-ink)",
        )}
        isDisabled={isDisabled}
        label={`تا ${label}`}
        placeholder="تا تاریخ"
        showCalendarIcon
        value={to}
        onChange={(next) => update(from, next)}
      />
    </div>
  );
}

/** The table filter panel: each row can be switched on and given a value. */
export function TableFilterPanel({ fields, values, onApply, onClear }: TableFilterPanelProps) {
  const isLocked = (field: TableFilterField) => field.required === true;
  const seedDraft = (source: Record<string, string>) => {
    const next = { ...source };
    for (const field of fields) {
      if (isLocked(field) && !next[field.id]) {
        next[field.id] = field.type === "date" ? "" : field.options?.[0]?.id || "";
      }
    }
    return next;
  };
  const [draft, setDraft] = useState<Record<string, string>>(seedDraft(values));
  const hasSelection = Object.values(draft).some(Boolean);

  const toggleField = (field: TableFilterField, enabled: boolean) => {
    if (isLocked(field)) return;
    setDraft((current) => {
      const next = { ...current };
      if (!enabled) {
        delete next[field.id];
        return next;
      }
      next[field.id] =
        field.type === "date"
          ? current[field.id] ?? ""
          : current[field.id] || field.options?.[0]?.id || "";
      return next;
    });
  };

  return (
    <div className="flex w-[332px] max-w-[calc(100vw-2rem)] flex-col gap-3 p-4 text-right">
      <h3 className="text-[15px] font-bold text-(--dash-ink)">فیلترهای جدول</h3>
      <div className="h-px w-full bg-(--dash-border)" />

      <div className="flex max-h-[min(440px,calc(100dvh-12rem))] flex-col gap-3 overflow-y-auto pe-1">
        {fields.map((field) => {
          const isDate = field.type === "date";
          const value = draft[field.id] ?? "";
          const locked = isLocked(field);
          const enabled = locked ? true : isDate ? field.id in draft : Boolean(value);
          if (isDate) {
            return (
              <div key={field.id} className="flex flex-col gap-2">
                <Checkbox
                  aria-label={field.label}
                  className="w-auto shrink-0 self-start"
                  isDisabled={locked}
                  isSelected={enabled}
                  onChange={(isSelected) => toggleField(field, isSelected)}
                >
                  <Checkbox.Content className="gap-2">
                    <Checkbox.Control className="size-[18px] rounded-[5px] bg-(--dash-checkbox-idle)">
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    <span className="whitespace-nowrap text-sm text-(--dash-ink)">
                      {field.label}
                    </span>
                  </Checkbox.Content>
                </Checkbox>
                <FilterDateRange
                  label={field.label}
                  value={value}
                  isDisabled={!enabled}
                  onChange={(next) => setDraft((current) => ({ ...current, [field.id]: next }))}
                />
              </div>
            );
          }
          return (
            <div key={field.id} className="flex items-center justify-between gap-3">
              <Checkbox
                aria-label={field.label}
                className="w-auto shrink-0"
                isDisabled={locked}
                isSelected={enabled}
                onChange={(isSelected) => toggleField(field, isSelected)}
              >
                <Checkbox.Content className="gap-2">
                  <Checkbox.Control className="size-[18px] rounded-[5px] bg-(--dash-checkbox-idle)">
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  <span className="whitespace-nowrap text-sm text-(--dash-ink)">{field.label}</span>
                </Checkbox.Content>
              </Checkbox>
              <div className="w-[140px] shrink-0">
                <FilterSelect
                  isDisabled={!enabled}
                  label={field.label}
                  options={field.options ?? []}
                  value={value || field.options?.[0]?.id || ""}
                  onChange={(next) => setDraft((current) => ({ ...current, [field.id]: next }))}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <div className="h-px w-full bg-(--dash-border)" />
        <div className="flex items-center gap-2">
          <Button
            className={cn(
              "flex-1 px-6 data-[disabled=true]:!opacity-100",
              hasSelection
                ? "!bg-(--dash-action) !text-white"
                : "!bg-[#EBEBEC] !text-(--dash-muted)",
            )}
            isDisabled={!hasSelection}
            variant="primary"
            onPress={() => onApply(draft)}
          >
            اعمال فیلتر
          </Button>
          <Button
            className="flex-1 px-6 !text-[#18181B]"
            variant="secondary"
            onPress={() => {
              setDraft(
                Object.fromEntries(
                  fields.map((field) => [
                    field.id,
                    isLocked(field)
                      ? field.type === "date"
                        ? ""
                        : field.options?.[0]?.id || ""
                      : "",
                  ]),
                ),
              );
              onClear();
            }}
          >
            پاک کردن
          </Button>
        </div>
      </div>
    </div>
  );
}
