import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  functionNames,
  operatorRows,
  type BuilderVariable,
} from "../builder-data";
import { FormulaVariableRow } from "./FormulaVariableRow";

function PanelTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-[#18181B]">
      <span className="size-1.5 shrink-0 rounded-full bg-[#636363]" />
      {children}
    </h2>
  );
}

export function FormulaSidebar({
  variables,
  usedNames,
  numbers,
  derived,
  validKeys,
  readOnly,
  onInsert,
  onRemoveVariable,
  onNumberChange,
}: {
  variables: BuilderVariable[];
  usedNames: Set<string>;
  numbers: Record<string, string>;
  derived: Record<string, number>;
  validKeys: Set<string>;
  readOnly: boolean;
  onInsert: (token: string) => void;
  onRemoveVariable: (name: string) => void;
  onNumberChange: (name: string, value: string) => void;
}) {
  const operatorButton =
    "h-8 min-w-[42px] rounded-[8px] bg-[#EBEBEC] px-2 pt-[3px] text-[15px] font-medium text-[#18181B] hover:bg-[#E6E6EA]";
  const functionButton =
    "h-8 min-w-0 rounded-[8px] border border-[#EFEFF2] bg-[#F8F8F8] px-3 pt-[3px] text-[15px] font-medium text-[#18181B] hover:bg-[#ECECEF]";

  return (
    <aside className={cn("flex flex-col gap-2.5 xl:order-2 xl:h-full xl:min-h-0", readOnly && "opacity-50 pointer-events-none")}>
      <p className="text-left text-xs text-[#62626B] xl:hidden">برای افزودن به فرمول، یک مورد را انتخاب کنید.</p>
      <div className="flex flex-col gap-4 rounded-[16px] border border-[#F0EFF4] bg-white px-4 py-4 shadow-[0_2px_12px_rgba(30,25,60,0.035)] sm:px-6 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
        <section className="flex flex-col gap-2">
          <PanelTitle>عملگرها</PanelTitle>
          <div className="flex flex-col gap-1.5" dir="ltr">
            {operatorRows.map((row, r) => (
              <div key={r} className="flex justify-center gap-1.5">
                {row.map((token) => (
                  <Button
                    key={token}
                    preventFocusOnPress
                    className={operatorButton}
                    variant="ghost"
                    onPress={() => onInsert(token)}
                  >
                    {token}
                  </Button>
                ))}
              </div>
            ))}
          </div>
        </section>
        <section className="mt-2 flex flex-col gap-2">
          <PanelTitle>توابع</PanelTitle>
          <div className="flex flex-col gap-1.5" dir="ltr">
            <div className="flex justify-center gap-1.5">
              {functionNames.slice(0, 5).map((name) => (
                <Button
                  key={name}
                  preventFocusOnPress
                  className={functionButton}
                  variant="ghost"
                  onPress={() => onInsert(name)}
                >
                  {name}
                </Button>
              ))}
            </div>
            <div className="flex justify-center gap-1.5">
              {functionNames.slice(5).map((name) => (
                <Button
                  key={name}
                  preventFocusOnPress
                  className={functionButton}
                  variant="ghost"
                  onPress={() => onInsert(name)}
                >
                  {name}
                </Button>
              ))}
            </div>
          </div>
        </section>
        <section className="mt-2 mb-2 flex flex-col gap-2 xl:min-h-52">
          <div className="flex items-center justify-between gap-2">
            <PanelTitle>مقادیر عوامل</PanelTitle>
            <span className="text-[9px] text-(--dash-muted)">برای آزمایش فرمول، مقادیر را تغییر دهید.</span>
          </div>
          <div className="flex flex-col gap-0.5 xl:min-h-0 xl:overflow-y-auto xl:overscroll-contain">
            {variables.map((variable) => (
              <FormulaVariableRow
                key={variable.name}
                isOn={usedNames.has(variable.name)}
                isSelected={variable.kind === "toggle" && usedNames.has(variable.name)}
                value={
                  variable.kind === "computed"
                    ? String(derived[variable.name] ?? "")
                    : (numbers[variable.name] ?? "")
                }
                isDisabled={
                  variable.kind === "computed" &&
                  variable.source !== undefined &&
                  !validKeys.has(variable.source)
                }
                variable={variable}
                onSelect={() => onInsert(variable.name)}
                onRemove={() => onRemoveVariable(variable.name)}
                onValue={(next) => onNumberChange(variable.name, next)}
                readOnly={readOnly}
              />
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}
