import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useParams, useSearchParams } from "react-router";
import { readFormulas, saveFormulas } from "../api";
import { builderConfigs, defaultFormulas } from "../builder-data";
import { FormulaBuilderHeader } from "../components/FormulaBuilderHeader";
import { FormulaCard } from "../components/FormulaCard";
import { tokenize } from "../components/FormulaPreview";
import { FormulaSaveBar } from "../components/FormulaSaveBar";
import { FormulaSidebar } from "../components/FormulaSidebar";
import { type FormulaTabId } from "../data";
import { checkFormula, evaluateWater, loadFormulaEvaluator, type WaterCheck } from "../evaluate";

const fields: Record<FormulaTabId, [key: string, title: string][]> = {
  water: [
    ["ourSub", "آبونمان"],
    ["waterUsageCost", "هزینه مصرف آب"],
    ["excessWaterUsageCost", "هزینه مازاد مصرف آب"],
    ["netOurSub", "آبونمان نگهداری شبکه"],
    ["humanWaste", "تولید پساب انسانی"],
    ["industrialWaste", "تولید پساب صنعتی"],
    ["humanWasteCost", "هزینه پساب انسانی"],
    ["industrialWasteCost", "هزینه پساب صنعتی"],
    ["pollutionFines", "جریمه آلایندگی"],
    ["tax", "مالیات و عوارض ارزش افزوده"],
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

function Builder({ type, recordId }: { type: FormulaTabId; recordId?: string }) {
  const config = builderConfigs[type];
  const isNewFormula = !recordId || recordId === "new";
  const [edits, setFormulas] = useState<Record<string, string>>({});
  const [engineReady, setEngineReady] = useState(false);
  const queryClient = useQueryClient();
  const readOnly = !recordId || recordId === "new" ? false : true;
  const saved = useQuery({
    queryKey: ["financial-formulas", type, recordId],
    queryFn: () => readFormulas(type, recordId),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const isNew = isNewFormula;
  // Repeated "==" counts as one, for the engine, the preview and saving alike.
  const formulas: Record<string, string> = Object.fromEntries(
    Object.entries({
      ...(isNew ? {} : defaultFormulas[type]),
      ...saved.data,
      ...edits,
    }).map(([key, value]) => [key, value.replace(/(?<![<>!])=(?:\s*=)+/g, "==")]),
  );
  const [active, setActive] = useState(fields[type][0]![0]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [numbers, setNumbers] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.variables.map((v) => [v.name, v.kind === "number" ? String(v.count) : ""])),
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [cursor, setCursor] = useState(0);
  const activeInputRef = useRef<HTMLDivElement>(null);

  const focusActiveInput = () => {
    activeInputRef.current?.focus();
    requestAnimationFrame(() => activeInputRef.current?.focus());
  };

  const usedNames = new Set(fields[type].flatMap(([key]) => tokenize(formulas[key] ?? "") as string[]));
  const values = Object.fromEntries(
    config.variables.map((v) => [v.name, v.kind === "toggle" ? Number(usedNames.has(v.name)) : Number(numbers[v.name] ?? "")]),
  );
  useEffect(() => {
    let active = true;
    loadFormulaEvaluator()
      .then(() => {
        if (active) setEngineReady(true);
      })
      .catch(() => {
        if (active) setMessage("موتور فرمول بارگذاری نشد");
      });
    return () => {
      active = false;
    };
  }, []);

  const water = type === "water" && engineReady ? evaluateWater(formulas, values) : null;
  const checks: ({ key: string; title: string; lockedBy?: string } & WaterCheck)[] =
    fields[type].map(([key, title]) => ({
      key,
      title,
      ...(!engineReady
        ? {}
        : type === "water"
          ? water?.checks[key as keyof NonNullable<typeof water>["checks"]]
          : checkFormula(type, key, formulas[key] ?? "", values)),
    }));
  if (type === "water") {
    // A formula stays disabled until every formula before it is valid.
    checks.forEach((check, index) => {
      const blocker = checks.slice(0, index).find((previous) => !previous.valid);
      if (blocker) check.lockedBy = blocker.title;
    });
  }
  const validKeys = new Set(checks.filter((c) => c.valid).map((c) => c.key));
  const ready = engineReady && checks.every((c) => c.valid);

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
    if (token === "()") splice(0, ["(", ")"], at + 1);
    else if (token.endsWith("()")) {
      const name = token.slice(0, -2);
      splice(0, [name, "(", ...(name === "IF" ? [",", ","] : []), ")"], at + 2);
    } else {
      const next = insertions[token] ?? token;
      // "=" already inserts "==", so a second press must not add another one.
      if (next !== "==" || tokens[at - 1] !== "==") splice(0, [next], at + 1);
    }
    focusActiveInput();
  };

  const removeVariable = (name: string) => {
    const removedBefore = tokens.slice(0, at).filter((token) => token === name).length;
    const next = tokens.filter((token) => token !== name);
    setFormula(active, next.join(" ").replace(/(\w) \(/g, "$1(").replace(/\( /g, "(").replace(/ ([,)])/g, "$1"));
    setCursor(Math.max(0, at - removedBefore));
    focusActiveInput();
  };

  const focusCard = (key: string) => {
    if (key === active) return;
    setActive(key);
    setCursor(Number.MAX_SAFE_INTEGER);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const { key } = event;
    const previous = tokens[at - 1] ?? "";
    const isNumber = /^\d/.test(previous);
    if (/^[\d.]$/.test(key)) {
      splice(isNumber ? 1 : 0, [isNumber ? previous + key : key], isNumber ? at : at + 1);
      event.preventDefault();
      return;
    }
    if (key === "Backspace" && at > 0) {
      let nextTokens = [...tokens];
      let newCursor = at - 1;
      if (isNumber && previous.length > 1) {
        nextTokens.splice(at - 1, 1, previous.slice(0, -1));
        newCursor = at;
      } else {
        nextTokens.splice(at - 1, 1);
        newCursor = at - 1;
      }
      setFormula(active, nextTokens.join(" ").replace(/(\w) \(/g, "$1(").replace(/\( /g, "(").replace(/ ([,)])/g, "$1"));
      setCursor(newCursor);
      event.preventDefault();
      return;
    }
    if (key === "ArrowLeft") {
      setCursor(Math.max(0, at - 1));
      event.preventDefault();
      return;
    }
    if (key === "ArrowRight") {
      setCursor(at + 1);
      event.preventDefault();
      return;
    }
    const opKeys = new Set(["+", "-", "*", "/", "(", ")", ",", "<", ">", "=", "!", "&", "|"]);
    if (opKeys.has(key)) {
      // Typing "==" gives one operator: the first "=" already inserted it.
      if (previous === "==" && key === "=") {
        event.preventDefault();
        return;
      }
      let token = key;
      let remove = 0;
      if (previous === "<" && key === "=") {
        token = "<=";
        remove = 1;
      } else if (previous === ">" && key === "=") {
        token = ">=";
        remove = 1;
      } else if (previous === "=" && key === "=") {
        token = "==";
        remove = 1;
      } else if (previous === "!" && key === "=") {
        token = "!=";
        remove = 1;
      } else if (previous === "&" && key === "&") {
        token = "&&";
        remove = 1;
      } else if (previous === "|" && key === "|") {
        token = "||";
        remove = 1;
      } else if (key === "=") {
        token = "==";
      }
      if (remove > 0) splice(remove, [token], at);
      else splice(0, [token], at + 1);
      event.preventDefault();
      return;
    }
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

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <FormulaSaveBar
        readOnly={readOnly}
        status={message || saved.error?.message || ""}
        ready={ready}
        saving={saving}
        onSave={save}
      />
      <div className="grid grid-cols-1 items-start gap-5 xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(0,1fr)_486px] xl:items-stretch xl:gap-6">
        <FormulaSidebar
          variables={config.variables}
          usedNames={usedNames}
          numbers={numbers}
          derived={water?.derived ?? {}}
          validKeys={validKeys}
          readOnly={readOnly}
          onInsert={insert}
          onRemoveVariable={removeVariable}
          onNumberChange={(name, value) => setNumbers((previous) => ({ ...previous, [name]: value }))}
        />

        <div className="flex flex-col gap-4 xl:h-full xl:min-h-0 xl:overflow-y-auto xl:pe-1">
          {checks.map(({ key, title, valid, result, outputs, error, lockedBy }) => (
            <FormulaCard
              key={key}
              title={title}
              source={formulas[key] ?? ""}
              cursor={active === key ? at : null}
              expanded={!!expanded[key]}
              readOnly={readOnly}
              isActive={active === key}
              valid={valid}
              result={result}
              outputs={outputs}
              lockedBy={lockedBy}
              error={error}
              onFocus={() => focusCard(key)}
              onToggleExpanded={() => setExpanded((previous) => ({ ...previous, [key]: !previous[key] }))}
              onClear={() => setFormula(key, "")}
              onKeyDown={onKeyDown}
              inputRef={active === key ? activeInputRef : undefined}
              onCursor={(index) => {
                if (readOnly) return;
                setActive(key);
                setCursor(index);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function FormulaBuilderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const type = resolveType(id, params.get("type"));
  const config = builderConfigs[type];

  return (
    <div className="flex flex-col gap-5 pb-6 text-(--dash-ink) xl:h-[calc(100dvh-156px)] xl:pb-0">
      <FormulaBuilderHeader title={config.title} />
      <Builder key={`${type}-${id ?? ""}`} recordId={id} type={type} />
    </div>
  );
}
