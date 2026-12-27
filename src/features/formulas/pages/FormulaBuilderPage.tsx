import { Switch } from "@heroui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { cn } from "@/lib/cn";
import { readFormulas, saveFormulas } from "../api";
import {
  builderConfigs,
  defaultFormulas,
  functionNames,
  operatorRows,
  type BuilderVariable,
} from "../builder-data";
import { FormulaCanvas, tokenize } from "../components/FormulaPreview";
import { SegmentedTabs } from "@/shared/components/SegmentedTabs";
import { formulaTabs, type FormulaTabId } from "../data";
import { evaluate, parse } from "../evaluate";

const fields: Record<FormulaTabId, [key: string, title: string][]> = {
  water: [
    ["ourSub", "فرمول امتیاز ریسک"],
    ["waterUsageCost", "فرمول آب‌بها"],
    ["excessWaterUsageCost", "فرمول مصرف مازاد"],
    ["netOurSub", "فرمول هزینه نگهداری شبکه"],
    ["humanWaste", "فرمول پساب انسانی"],
    ["industrialWaste", "فرمول پساب صنعتی"],
    ["humanWasteCost", "فرمول هزینه دفع پساب انسانی"],
    ["industrialWasteCost", "فرمول هزینه دفع پساب صنعتی"],
    ["pollutionFines", "فرمول جریمه آلایندگی"],
    ["tax", "فرمول مالیات"],
  ],
  waste: [
    ["garbageCost", "فرمول هزینه زباله"],
    ["wasteCost", "فرمول هزینه نخاله"],
  ],
  monthly: [["monthlyServiceCost", "فرمول شارژ ماهیانه"]],
};

const insertions: Record<string, string> = { "−": "-", "×": "*", "÷": "/", "=": "==", "≠": "!=", "≤": "<=", "≥": ">=" };

function resolveType(id: string | undefined, query: string | null): FormulaTabId {
  const raw = query ?? id?.split("-")[0];
  return raw === "waste" || raw === "monthly" ? raw : "water";
}

function PanelTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-[#18181B]">
      <span className="size-1.5 shrink-0 rounded-full bg-[#636363]" />
      {children}
    </h2>
  );
}

function VariableRow({
  variable,
  isSelected,
  isOn,
  onSelect,
  onRemove,
  onToggle,
  value,
  onValue,
}: {
  variable: BuilderVariable;
  isSelected: boolean;
  isOn: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onToggle: (isOn: boolean) => void;
  value: string;
  onValue: (value: string) => void;
}) {
  if (variable.kind === "toggle") {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-[9px] px-1.5 py-1.5 transition-colors",
          isSelected ? "bg-[#F5F5F7]" : "hover:bg-[#F7F7FA]",
        )}
      >
        <span className="w-[84px] shrink-0 truncate text-[10.5px] text-[#71717A]">{variable.label}</span>
        <span className="min-w-0 flex-1 truncate text-start text-[11px] font-medium text-[#2F80ED]" dir="ltr">
          {variable.name}
        </span>
        <Switch
          aria-label={variable.label}
          className="group shrink-0"
          isSelected={isOn}
          size="sm"
          onChange={(next) => {
            if (next) onSelect();
            else onRemove();
            onToggle(next);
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
    <div className="flex items-center gap-2 rounded-[9px] px-1.5 py-1.5 transition-colors hover:bg-[#F7F7FA]">
      <span className="w-[84px] shrink-0 truncate text-[10.5px] text-[#71717A]">{variable.label}</span>
      <button
        className="min-w-0 flex-1 cursor-text truncate text-start text-[11px] font-medium text-[#2F80ED] outline-none"
        dir="ltr"
        type="button"
        onClick={onSelect}
      >
        {variable.name}
      </button>
      <input
        aria-label={variable.label}
        className={cn(
          "h-7 w-16 shrink-0 rounded-[41px] border border-[#ECECEF] bg-[#F1F1F4] text-[10px] font-medium text-[#3F3F46] outline-none focus:bg-white",
          "text-left",
        )}
        type="number"
        value={value}
        onChange={(e) => onValue(e.target.value)}
      />
    </div>
  );
}

function check(source: string, values: Record<string, number>) {
  if (!source.trim()) return {};
  try {
    return { valid: true, result: evaluate(parse(source), values) };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

function Builder({ type, recordId }: { type: FormulaTabId; recordId?: string }) {
  const config = builderConfigs[type];
  const [edits, setFormulas] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();
  const saved = useQuery({
    queryKey: ["financial-formulas", type, recordId],
    queryFn: () => readFormulas(type, recordId),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const formulas: Record<string, string> = { ...defaultFormulas[type], ...saved.data, ...edits };
  const [active, setActive] = useState(fields[type][0]![0]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [numbers, setNumbers] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.variables.map((v) => [v.name, v.kind === "number" ? String(v.count) : ""])),
  );
  const [toggles, setToggles] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(config.variables.map((v) => [v.name, v.kind === "toggle" && !!v.defaultOn])),
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [cursor, setCursor] = useState(0);

  const values = Object.fromEntries(
    config.variables.map((v) => [v.name, v.kind === "toggle" ? Number(toggles[v.name] ?? false) : Number(numbers[v.name] ?? "")]),
  );
  const checks = fields[type].map(([key, title]) => ({ key, title, ...check(formulas[key] ?? "", values) }));
  const ready = checks.every((c) => c.valid);

  const setFormula = (key: string, text: string) => {
    setFormulas((previous) => ({ ...previous, [key]: text }));
    setMessage("");
  };

  const tokens = tokenize(formulas[active] ?? "") as string[];
  const at = Math.min(cursor, tokens.length);

  const splice = (remove: number, added: string[], caret: number) => {
    const next = [...tokens];
    next.splice(at - remove, remove, ...added);
    setFormula(active, next.join(" ").replace(/(\w) \(/g, "$1(").replace(/\( /g, "(").replace(/ ([,)])/g, "$1"));
    setCursor(caret);
  };

  const insert = (token: string) => {
    if (token === "()") return splice(0, ["(", ")"], at + 1);
    if (token.endsWith("()")) {
      const name = token.slice(0, -2);
      return splice(0, [name, "(", ...(name === "IF" ? [",", ","] : []), ")"], at + 2);
    }
    splice(0, [insertions[token] ?? token], at + 1);
  };

  const removeToken = (token: string) => {
    const index = tokens.indexOf(token);
    if (index === -1) return;
    const next = [...tokens];
    next.splice(index, 1);
    setFormula(active, next.join(" ").replace(/(\w) \(/g, "$1(").replace(/\( /g, "(").replace(/ ([,)])/g, "$1"));
    setCursor(index);
  };

  const focusCard = (key: string) => {
    if (key === active) return;
    setActive(key);
    setCursor(Number.MAX_SAFE_INTEGER);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const { key } = event;
    const previous = tokens[at - 1] ?? "";
    const isNumber = /^\d/.test(previous);
    if (/^[\d.]$/.test(key)) splice(isNumber ? 1 : 0, [isNumber ? previous + key : key], isNumber ? at : at + 1);
    else if (key === "Backspace" && at > 0) {
      if (isNumber && previous.length > 1) splice(1, [previous.slice(0, -1)], at);
      else splice(1, [], at - 1);
    } else if (key === "ArrowLeft") setCursor(Math.max(0, at - 1));
    else if (key === "ArrowRight") setCursor(at + 1);
    else return;
    event.preventDefault();
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    try {
      await saveFormulas(type, Object.fromEntries(fields[type].map(([key]) => [key, formulas[key] ?? ""])));
      void queryClient.invalidateQueries({ queryKey: ["financial-formulas", type] });
      void queryClient.invalidateQueries({ queryKey: ["financial-formulas-list", type] });
      setMessage("فرمول‌ها ذخیره شد");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const operatorButton =
    "flex h-8 min-w-[42px] cursor-pointer items-center justify-center rounded-[8px] bg-[#EBEBEC] px-2 pt-[3px] text-[15px] font-medium text-[#18181B] outline-none transition-colors hover:bg-[#E6E6EA]";
  const functionButton =
    "flex h-8 cursor-pointer items-center justify-center rounded-[8px] border border-[#EFEFF2] bg-[#F8F8F8] px-3 pt-[3px] text-[15px] font-medium text-[#18181B] outline-none transition-colors hover:bg-[#ECECEF]";

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_486px] lg:gap-6">
      <aside className="flex flex-col gap-2.5 lg:sticky lg:top-[116px] lg:order-2 lg:max-h-[calc(100dvh-132px)]">
        <p className="text-left text-xs text-[#62626B] lg:hidden">برای افزودن به فرمول، یک مورد را انتخاب کنید.</p>
        <div className="flex flex-col gap-4 rounded-[16px] border border-[#F0EFF4] bg-white px-6 py-4 shadow-[0_2px_12px_rgba(30,25,60,0.035)] lg:min-h-0 lg:overflow-y-auto">
          <section className="flex flex-col gap-2">
            <PanelTitle>عملگرها</PanelTitle>
            <div className="flex flex-col gap-1.5" dir="ltr">
              {operatorRows.map((row, r) => (
                <div key={r} className="flex justify-center gap-1.5">
                  {row.map((token) => (
                    <button
                      key={token}
                      className={operatorButton}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insert(token)}
                    >
                      {token}
                    </button>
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
                  <button
                    key={name}
                    className={functionButton}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insert(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div className="flex justify-center gap-1.5">
                {functionNames.slice(5).map((name) => (
                  <button
                    key={name}
                    className={functionButton}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insert(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          </section>
          <section className="mt-2 mb-2 flex flex-col gap-2 lg:min-h-52">
            <div className="flex items-center justify-between gap-2">
              <PanelTitle>مقادیر عوامل</PanelTitle>
              <span className="text-[9px] text-(--dash-muted)">برای آزمایش فرمول، مقادیر را تغییر دهید.</span>
            </div>
            <div className="flex flex-col gap-0.5 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
              {config.variables.map((variable) => (
                <VariableRow
                  key={variable.name}
                  isOn={!!toggles[variable.name]}
                  isSelected={variable.kind === "toggle" && !!toggles[variable.name]}
                  value={numbers[variable.name] ?? ""}
                  variable={variable}
                  onSelect={() => insert(variable.name)}
                  onRemove={() => removeToken(variable.name)}
                  onToggle={(next) => setToggles((p) => ({ ...p, [variable.name]: next }))}
                  onValue={(next) => setNumbers((p) => ({ ...p, [variable.name]: next }))}
                />
              ))}
            </div>
          </section>
        </div>
      </aside>

      <div className="flex  flex-col gap-4">
        {checks.map(({ key, title, valid, result, error }) => (
          <article
            key={key}
            className={cn(
              "flex flex-col gap-3 rounded-[16px] border bg-white p-4 shadow-[0_2px_14px_rgba(30,25,60,0.035)] transition-colors",
              active === key ? "border-[#E5DDFB]" : "border-[#F1F0F5]",
            )}
            onFocus={() => focusCard(key)}
            onClick={() => focusCard(key)}
          >
            <header className="flex items-center justify-between gap-3 border-b border-[#F4F2F7] pb-3">
              <h2 className="text-[13px] font-bold text-[#292638]">{title}</h2>
              <div className="flex shrink-0 gap-1.5 text-[10px]">
                <button
                  className="cursor-pointer rounded-full bg-[#EAF4FF] px-3 py-1.5 font-medium text-[#2F80ED] outline-none transition-colors hover:bg-[#DDEBFF]"
                  type="button"
                  onClick={() => setExpanded((p) => ({ ...p, [key]: !p[key] }))}
                >
                  {expanded[key] ? "نمای فشرده" : "نمای گسترده"}
                </button>
                <button
                  className="cursor-pointer rounded-full bg-[#FFF1F0] px-3 py-1.5 font-medium text-[#EF4444] outline-none transition-colors hover:bg-[#FFE4E2]"
                  type="button"
                  onClick={() => setFormula(key, "")}
                >
                  پاک کردن
                </button>
              </div>
            </header>
            <div
              className="flex min-w-0 items-start gap-2.5 rounded-[12px] border border-[#ECECEF] bg-white p-2.5 transition-colors focus-within:border-[#C0B8FF]"
              dir="ltr"
            >
              <span className="pt-1 text-[15px] font-semibold text-[#6155E8]">fx</span>
              <div
                aria-label={title}
                className="min-h-[74px] min-w-0 flex-1 outline-none"
                role="textbox"
                tabIndex={0}
                onKeyDown={onKeyDown}
              >
                  <FormulaCanvas
                    cursor={active === key ? at : null}
                    expanded={!!expanded[key]}
                    tokens={tokenize(formulas[key] ?? "")}
                    onCursor={(index) => {
                      setActive(key);
                      setCursor(index);
                    }}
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
              </div>
              <span className="text-[#71717A]">
                نتیجه محاسبه:{" "}
                <b className="text-[12px] text-[#292638]">
                  {result !== undefined && Number.isFinite(result) ? result.toLocaleString("fa-IR") : "—"}
                </b>
              </span>
            </footer>
          </article>
        ))}
        <div className="flex items-center justify-end gap-3 rounded-[14px] border border-[#F0EFF4] bg-white px-4 py-3 text-xs shadow-[0_2px_10px_rgba(30,25,60,0.025)]">
          <span role="status" className="text-(--dash-muted)">
            {message || saved.error?.message}
          </span>
          <button
            className="cursor-pointer rounded-[10px] bg-[#1688E8] px-5 py-2.5 font-medium text-white outline-none shadow-sm transition-colors hover:bg-[#0877D4] disabled:opacity-40"
            disabled={!ready || saving}
            type="button"
            onClick={save}
          >
            {saving ? "در حال ذخیره…" : "ذخیره فرمول‌ها"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function FormulaBuilderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const type = resolveType(id, params.get("type"));
  const config = builderConfigs[type];

  return (
    <div className="flex flex-col gap-5 pb-6 text-(--dash-ink)">
      <header className="flex flex-col gap-3">
        <p className="mb-2 text-[10px] text-(--dash-muted)">امور مالی / {config.title}</p>
        <SegmentedTabs
          className="w-full max-w-[420px] self-start"
          items={formulaTabs}
          value={type}
          onChange={(next) => navigate(`/formulas/${next}`)}
        />
        <div className="flex flex-col gap-1">
          <h1 className="mt-4 text-lg font-bold text-[#292638]">فرمول‌ساز</h1>
          <div className="grid grid-cols-1 items-center lg:grid-cols-[minmax(0,1fr)_486px] lg:gap-6">
            <p className="text-[11px] text-(--dash-muted)">
              با انتخاب عوامل، عملگرها و توابع، فرمول خود را بسازید؛ برای ورود عدد از صفحه‌کلید استفاده کنید.
            </p>
            <p className="hidden text-left text-xs text-[#62626B] lg:block">برای افزودن به فرمول، یک مورد را انتخاب کنید.</p>
          </div>
        </div>
      </header>
      <Builder key={`${type}-${id ?? ""}`} recordId={id} type={type} />
    </div>
  );
}
