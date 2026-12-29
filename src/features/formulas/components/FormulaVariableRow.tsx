import { Button, Switch } from "@heroui/react";
import { cn } from "@/lib/cn";
import type { BuilderVariable } from "../builder-data";

export function FormulaVariableRow({
  variable,
  isSelected,
  isOn,
  onSelect,
  onRemove,
  value,
  onValue,
  readOnly,
  isDisabled,
}: {
  variable: BuilderVariable;
  isSelected: boolean;
  isOn: boolean;
  onSelect: () => void;
  onRemove: () => void;
  value: string;
  onValue: (value: string) => void;
  readOnly: boolean;
  isDisabled: boolean;
}) {
  if (variable.kind === "toggle") {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-[9px] px-1.5 py-1.5 transition-colors",
          isSelected ? "bg-[#F5F5F7]" : "hover:bg-[#F7F7FA]",
        )}
      >
        <span className="w-[128px] shrink-0 text-[10.5px] leading-4 text-[#71717A]">{variable.label}</span>
        <Button
          preventFocusOnPress
          className="h-auto min-w-0 flex-1 cursor-text justify-start rounded-md bg-transparent p-0 text-[11px] font-medium text-[#2F80ED] hover:bg-transparent"
          dir="ltr"
          variant="ghost"
          onPress={readOnly ? undefined : onSelect}
        >
          <span className="truncate">{variable.name}</span>
        </Button>
        <Switch
          aria-label={variable.label}
          className="group shrink-0 pointer-events-auto"
          isSelected={isOn}
          size="sm"
          onChange={(next) => {
            if (readOnly) return;
            if (next) onSelect();
            else onRemove();
          }}
        >
          <Switch.Content>
            <Switch.Control className="h-5 w-14 rounded-full bg-[#E4E4E7] group-data-[selected=true]:bg-[#1688E8]">
              <Switch.Thumb className="h-4 w-4 rounded-full" />
            </Switch.Control>
          </Switch.Content>
        </Switch>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-[9px] px-1.5 py-1.5 transition-colors hover:bg-[#F7F7FA]",
        isDisabled && "opacity-40",
      )}
    >
      <span className="w-[128px] shrink-0 text-[10.5px] leading-4 text-[#71717A]">{variable.label}</span>
      <Button
        preventFocusOnPress
        className="h-auto min-w-0 flex-1 cursor-text justify-start rounded-md bg-transparent p-0 text-[11px] font-medium text-[#2F80ED] hover:bg-transparent"
        dir="ltr"
        isDisabled={isDisabled}
        variant="ghost"
        onPress={onSelect}
      >
        <span className="truncate">{variable.name}</span>
      </Button>
      <input
        aria-label={variable.label}
        className={cn(
          "h-7 w-16 shrink-0 rounded-[41px] border border-[#ECECEF] bg-[#F1F1F4] px-2 text-left text-[10px] font-medium text-[#3F3F46] outline-none focus:bg-white [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
        )}
        disabled={isDisabled}
        readOnly={variable.kind === "computed"}
        type="number"
        value={value}
        onChange={(e) => onValue(e.target.value)}
      />
    </div>
  );
}
