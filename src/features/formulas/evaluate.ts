export type Node =
  | { t: "num"; v: string }
  | { t: "var"; v: string }
  | { t: "bin"; op: string; a: Node; b: Node }
  | { t: "call"; fn: string; args: Node[] };

const levels = [["||"], ["&&"], ["==", "!="], ["<", "<=", ">", ">="], ["+", "-"], ["*", "/"]];
const arity: Record<string, number> = { IF: 3, AND: 0, OR: 0, ROUND: 0, ABS: 1, SUM: 0, AVERAGE: 0 };

export function parse(source: string): Node {
  const re = /\s*(\d+(?:\.\d*)?|[A-Za-z_]\w*|\|\||&&|==|!=|<=|>=|[-+*/<>(),])/y;
  const tokens: string[] = [];
  const text = source.trimEnd();
  while (re.lastIndex < text.length) {
    const match = re.exec(text);
    if (!match) throw new Error("نویسه نامعتبر در فرمول");
    tokens.push(match[1]!);
  }
  let i = 0;
  const expect = (token: string) => {
    if (tokens[i++] !== token) throw new Error(`جای «${token}» خالی است`);
  };
  const binary = (level: number): Node => {
    if (level === levels.length) return unary();
    let a = binary(level + 1);
    while (levels[level]!.includes(tokens[i] ?? "")) {
      const op = tokens[i++]!;
      a = { t: "bin", op, a, b: binary(level + 1) };
    }
    return a;
  };
  const unary = (): Node => {
    const token = tokens[i++]!;
    if (token === "-") return { t: "bin", op: "-", a: { t: "num", v: "0" }, b: unary() };
    if (token === "(") {
      const inner = binary(0);
      expect(")");
      return inner;
    }
    if (/^\d/.test(token)) return { t: "num", v: token };
    if (!/^[A-Za-z_]/.test(token)) throw new Error("فرمول ناقص است");
    if (tokens[i] !== "(") return { t: "var", v: token };
    i++;
    const fn = token.toUpperCase();
    if (!(fn in arity)) throw new Error(`تابع ناشناخته: ${token}`);
    const args = [binary(0)];
    while (tokens[i] === ",") {
      i++;
      args.push(binary(0));
    }
    expect(")");
    if (arity[fn] && args.length !== arity[fn]) throw new Error(`تعداد ورودی‌های ${fn} درست نیست`);
    return { t: "call", fn, args };
  };
  const tree = binary(0);
  if (i < tokens.length) throw new Error(`«${tokens[i]}» اضافه است`);
  return tree;
}

export function evaluate(node: Node, values: Record<string, number>): number {
  if (node.t === "num") return Number(node.v);
  if (node.t === "var") {
    if (!(node.v in values)) throw new Error(`متغیر ناشناخته: ${node.v}`);
    return values[node.v] ?? 0;
  }
  if (node.t === "bin") {
    const a = evaluate(node.a, values);
    const b = evaluate(node.b, values);
    const ops: Record<string, number> = {
      "+": a + b, "-": a - b, "*": a * b, "/": a / b,
      "<": +(a < b), "<=": +(a <= b), ">": +(a > b), ">=": +(a >= b),
      "==": +(a === b), "!=": +(a !== b), "||": +!!(a || b), "&&": +!!(a && b),
    };
    return ops[node.op] ?? NaN;
  }
  const args = node.args.map((arg) => evaluate(arg, values));
  const sum = args.reduce((total, x) => total + x, 0);
  switch (node.fn) {
    case "IF": return args[0] ? args[1]! : args[2]!;
    case "AND": return +args.every(Boolean);
    case "OR": return +args.some(Boolean);
    case "ABS": return Math.abs(args[0]!);
    case "SUM": return sum;
    case "AVERAGE": return sum / args.length;
    default: {
      const factor = 10 ** (args[1] ?? 0);
      return Math.round(args[0]! * factor) / factor;
    }
  }
}
