import type { ReactNode } from "react";

function formatNumberToken(token: string) {
  const parts = token.split(".");
  const int = parts[0] ?? "";
  const dec = parts[1];
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec !== undefined ? `${grouped}.${dec}` : grouped;
}

const symbols: Record<string, string> = {
  "*": "×", "/": "÷", "-": "−", "==": "=", "!=": "≠", "<=": "≤", ">=": "≥", "||": "OR", "&&": "AND",
};
// One tone per nesting level: purple, violet, then green.
const tones = [
  { box: "border-[#C0B8FF] bg-[#F3F1FF]", bar: "border-l-[#6155E8]", text: "text-[#6155E8]" },
  { box: "border-[#CDB0FA] bg-[#EDE6FB]", bar: "border-l-[#8842D5]", text: "text-[#8842D5]" },
  { box: "border-[#ADC8B6] bg-[#E0E9E3]", bar: "border-l-[#367248]", text: "text-[#367248]" },
];
const toneAt = (depth: number) => tones[Math.min(depth, tones.length - 1)]!;
const labels = ["IF", "THEN", "ELSE"];

export const tokenize = (source: string) =>
  source.match(/\d+(?:\.\d*)?|[A-Za-z_]\w*|\|\||&&|==|!=|<=|>=|\S/g) ?? [];

type Props = {
  tokens: string[];
  cursor: number | null;
  expanded: boolean;
  onCursor: (index: number) => void;
};

export function FormulaCanvas({ tokens, cursor, expanded, onCursor }: Props) {
  let i = 0;
  const caret = (at: number) =>
    cursor === at && (
      <span key={`caret-${at}`} className="inline-block h-4 w-0.5 animate-pulse self-center bg-[#2F80ED]" />
    );
  const chip = (index: number, className: string, text: string) => (
    <button
      key={index}
      className={`cursor-text rounded-[5px] px-1.5 py-0.5 text-[11px] leading-5 outline-none ${className}`}
      type="button"
      onClick={() => onCursor(index + 1)}
    >
      {text}
    </button>
  );
  const gap = (index: number, from: number) => (
    <button
      key={`gap-${index}`}
      aria-label="جای خالی"
      className="h-5 w-7 rounded-[6px] border border-dashed border-[#B9A8E6] bg-white/40 outline-none"
      type="button"
      onClick={() => onCursor(from)}
    />
  );

  // A formula that is one call brings its own box; anything else gets the first-level box here.
  let open = 0;
  const closing = tokens.findIndex((t) => (t === "(" ? ++open : t === ")" ? --open : -1) === 0 && t === ")");
  const singleCall = tokens[1] === "(" && /^[A-Za-z_]/.test(tokens[0]!) && (closing === -1 || closing === tokens.length - 1);
  const inlineCommas = new Set<number>();
  const sequence = (depth: number, nested: boolean): ReactNode[] => {
    const out: ReactNode[] = [];
    while (i < tokens.length && !(nested && (tokens[i] === "," || tokens[i] === ")"))) {
      const at = i;
      const token = tokens[i]!;
      out.push(caret(at));
      if (tokens[i + 1] === "(" && /^[A-Za-z_]/.test(token)) {
        // Inside another call, a nested call starts on its own line and keeps its comma beside it.
        if (!nested) {
          out.push(call(depth));
          continue;
        }
        const box = call(depth);
        const last = i >= tokens.length || tokens[i] === "," || tokens[i] === ")";
        if (tokens[i] === ",") inlineCommas.add(i);
        out.push(
          <div key={`line-${at}`} className="flex basis-full items-end gap-1">
            {box}
            {last && caret(i)}
            {tokens[i] === "," && <span className="pb-2 text-[11px] text-[#71717A]">,</span>}
          </div>,
        );
        if (last) return out;
        continue;
      }
      i++;
      if (/^\d/.test(token)) out.push(chip(at, "bg-[#FFF2D9] font-medium text-[#A34C00]", formatNumberToken(token)));
      else if (/^[A-Za-z_]/.test(token)) out.push(chip(at, "bg-[#E8EDFF] font-medium text-[#324DDE]", token));
      else out.push(chip(at, "!px-0.5 text-[15px] font-medium text-[#71717A]", symbols[token] ?? token));
    }
    out.push(caret(i));
    return out;
  };

  const call = (depth: number) => {
    const start = i;
    const name = tokens[i]!.toUpperCase();
    i += 2;
    const args: { from: number; nodes: ReactNode[]; empty: boolean }[] = [];
    for (;;) {
      const from = i;
      const nodes = sequence(depth + 1, true);
      args.push({ from, nodes, empty: i === from });
      if (tokens[i] !== ",") break;
      i++;
    }
    const closed = tokens[i] === ")";
    if (closed) i++;
    const end = i;
    const isIf = name === "IF";
    const stacked = tokens.slice(start + 2, end).some((t, n) => t === "(" && /^[A-Za-z_]/.test(tokens[start + 1 + n]!));
    const tone = toneAt(depth);
    const root = singleCall && depth === 0;
    const lead = root && caret(0);
    const tail = root && closed && caret(end);
    const title = (
      <button
        className={`cursor-text text-start text-[11px] font-semibold leading-6 outline-none ${tone.text}`}
        type="button"
        onClick={() => onCursor(start)}
      >
        {name}(
      </button>
    );

    const header = (
      <div className={`flex items-center gap-1 ${stacked ? "basis-full" : ""}`}>
        {lead}
        {title}
      </div>
    );

    if (expanded) {
      return (
        <div
          key={start}
          className={`w-full rounded-[10px] border border-l-[3px] px-3 pt-2 pb-2.5 ${tone.box} ${tone.bar}`}
        >
          {header}
          <div className="mt-0.5 flex flex-col gap-1">
            {args.map((arg, n) => (
              <div key={arg.from} className="flex items-start gap-2">
                <span className={`w-9 shrink-0 pt-1 text-[9px] font-semibold leading-4 ${tone.text}`}>
                  {isIf ? labels[n] : n === 0 ? name : ""}
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 leading-6">
                  {arg.nodes}
                  {arg.empty && gap(arg.from, arg.from)}
                  {n < args.length - 1 && !inlineCommas.has(args[n + 1]!.from - 1) && <span className="text-[11px] text-[#71717A]">,</span>}
                </div>
              </div>
            ))}
          </div>
          {closed && (
            <div className="flex items-center gap-1">
              <button
                className={`cursor-text text-[11px] leading-5 outline-none ${tone.text}`}
                type="button"
                onClick={() => onCursor(end)}
              >
                )
              </button>
              {tail}
            </div>
          )}
        </div>
      );
    }

    const frame = `${depth > 0 || root ? `rounded-[10px] border px-2.5 py-2 ${tone.box}` : ""} ${
      stacked || root ? "flex w-full flex-wrap items-center gap-x-1 gap-y-1.5" : "inline-flex flex-wrap items-center gap-x-1 gap-y-0.5"
    }`;
    return (
      <div key={start} className={frame}>
        {header}
        {args.map((arg, n) => (
          <span key={arg.from} className="contents">
            {arg.nodes}
            {arg.empty && gap(arg.from, arg.from)}
            {n < args.length - 1 && !inlineCommas.has(args[n + 1]!.from - 1) && <span className="text-[11px] text-[#71717A]">,</span>}
          </span>
        ))}
        {closed && (
          <div className={`flex items-center gap-1 ${stacked ? "basis-full" : ""}`}>
            <button
              className={`cursor-text text-[11px] leading-5 outline-none ${tone.text}`}
              type="button"
              onClick={() => onCursor(end)}
            >
              )
            </button>
            {tail}
          </div>
        )}
      </div>
    );
  };

  const frame = singleCall ? "" : `rounded-[10px] border px-2.5 py-2 ${tones[0]!.box}`;

  return <div className={`flex flex-wrap items-start gap-1.5 text-[12px] leading-6 ${frame}`}>{singleCall ? call(0) : sequence(0, false)}</div>;
}
