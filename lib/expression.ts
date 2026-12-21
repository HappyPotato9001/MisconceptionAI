export type Expr =
  | { kind: "number"; text: string }
  | { kind: "variable"; name: string }
  | { kind: "pi" }
  | { kind: "neg" | "root" | "abs"; arg: Expr }
  | {
      kind: "binary";
      op: "+" | "-" | "*" | "/" | "^";
      left: Expr;
      right: Expr;
    };

export class MathInputError extends Error {
  constructor(message = "Unsupported mathematical notation.") {
    super(message);
  }
}

function requireMath(condition: unknown, message?: string): asserts condition {
  if (!condition) throw new MathInputError(message);
}

export function parseExpression(source: string): Expr {
  requireMath(source.length <= 200 && !/[\d.]\s+[\d.]/.test(source));
  const input = source
    .replace(/\\(?:left|right)(?![a-z])/g, "")
    .replace(/−/g, "-")
    .replace(/×|\\(?:times|cdot)(?![a-z])/g, "*")
    .replace(/÷|\\div(?![a-z])/g, "/")
    .replace(/\s/g, "");
  let pos = 0;
  let depth = 0;
  const peek = () => input[pos];
  function take(token: string) {
    if (!input.startsWith(token, pos)) return false;
    pos += token.length;
    return true;
  }
  function group(open: string, close: string, inAbs = false) {
    requireMath(take(open) && ++depth <= 32);
    const value = sum(inAbs);
    requireMath(take(close));
    depth--;
    return value;
  }
  function atom(): Expr {
    if (peek() === "(") return group("(", ")");
    if (peek() === "{") return group("{", "}");
    if (peek() === "|") return { kind: "abs", arg: group("|", "|", true) };
    if (take("\\frac") || take("\\dfrac") || take("\\tfrac"))
      return {
        kind: "binary",
        op: "/",
        left: group("{", "}"),
        right: group("{", "}"),
      };
    if (take("√")) return { kind: "root", arg: atom() };
    if (take("\\sqrt")) return { kind: "root", arg: group("{", "}") };
    if (take("π") || take("\\pi")) return { kind: "pi" };
    const number = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(input.slice(pos))?.[0];
    if (number) {
      pos += number.length;
      return { kind: "number", text: number };
    }
    const name = peek();
    requireMath(name && /^[a-z]$/i.test(name));
    pos++;
    return { kind: "variable", name };
  }
  // Powers associate to the right. A unary minus outside the base binds less tightly.
  function unary(): Expr {
    if (take("-")) return { kind: "neg", arg: unary() };
    if (take("+")) return unary();
    const left = atom();
    return take("^") ? { kind: "binary", op: "^", left, right: unary() } : left;
  }
  function product(inAbs: boolean): Expr {
    let left = unary();
    for (;;) {
      const next = peek();
      const op = take("*")
        ? "*"
        : take("/")
          ? "/"
          : next && (/[a-z(π√\\]/i.test(next) || (next === "|" && !inAbs))
            ? "*"
            : null;
      if (!op) return left;
      left = { kind: "binary", op, left, right: unary() };
    }
  }
  function sum(inAbs: boolean): Expr {
    let left = product(inAbs);
    while (peek() === "+" || peek() === "-") {
      const op = input[pos++] as "+" | "-";
      left = { kind: "binary", op, left, right: product(inAbs) };
    }
    return left;
  }
  const tree = sum(false);
  requireMath(pos === input.length);
  return tree;
}

export type Rational = { n: bigint; d: bigint };
const abs = (n: bigint) => (n < 0n ? -n : n);
function rational(n: bigint, d = 1n): Rational {
  requireMath(d !== 0n, "Division by zero is undefined.");
  requireMath(
    n.toString(2).length <= 8192 && d.toString(2).length <= 8192,
    "Calculation is too large.",
  );
  let a = abs(n),
    b = abs(d);
  while (b) [a, b] = [b, a % b];
  const sign = d < 0n ? -1n : 1n;
  return { n: (sign * n) / a, d: (sign * d) / a };
}
const zero = rational(0n),
  one = rational(1n);
const add = (a: Rational, b: Rational) =>
  rational(a.n * b.d + b.n * a.d, a.d * b.d);
const neg = (a: Rational) => ({ n: -a.n, d: a.d });
const mul = (a: Rational, b: Rational) => rational(a.n * b.n, a.d * b.d);
const div = (a: Rational, b: Rational) => rational(a.n * b.d, a.d * b.n);
export const equalRational = (a: Rational, b: Rational) =>
  a.n === b.n && a.d === b.d;
function decimal(text: string) {
  const [whole, part = ""] = text.split(".");
  return rational(BigInt(whole + part), 10n ** BigInt(part.length));
}
function integerRoot(n: bigint) {
  requireMath(n >= 0n, "Square roots require a nonnegative input.");
  if (!n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) {
    const next = (x + n / x) / 2n;
    if (next >= x) break;
    x = next;
  }
  requireMath(
    x * x === n,
    "Only exact rational square roots are supported in the step checker.",
  );
  return x;
}
type Affine = { constant: Rational; coefficient: Rational };
const constant = (value: Rational): Affine => ({
  constant: value,
  coefficient: zero,
});
export function affine(expr: Expr): Affine {
  switch (expr.kind) {
    case "number":
      return constant(decimal(expr.text));
    case "variable":
      return { constant: zero, coefficient: one };
    case "pi":
      throw new MathInputError("Exact checks do not support π.");
    case "neg": {
      const a = affine(expr.arg);
      return { constant: neg(a.constant), coefficient: neg(a.coefficient) };
    }
    case "root":
    case "abs": {
      const a = affine(expr.arg);
      requireMath(
        !a.coefficient.n,
        "Only constant roots and absolute values are supported.",
      );
      return constant(
        expr.kind === "root"
          ? rational(integerRoot(a.constant.n), integerRoot(a.constant.d))
          : rational(abs(a.constant.n), a.constant.d),
      );
    }
    case "binary": {
      const a = affine(expr.left),
        b = affine(expr.right);
      const x = a.constant,
        y = b.constant,
        m = a.coefficient,
        n = b.coefficient;
      switch (expr.op) {
        case "+":
          return { constant: add(x, y), coefficient: add(m, n) };
        case "-":
          return { constant: add(x, neg(y)), coefficient: add(m, neg(n)) };
        case "*":
          requireMath(!m.n || !n.n, "Nonlinear expressions are unsupported.");
          return {
            constant: mul(x, y),
            coefficient: add(mul(m, y), mul(n, x)),
          };
        case "/":
          requireMath(!n.n, "Variable denominators are unsupported.");
          return { constant: div(x, y), coefficient: div(m, y) };
        case "^": {
          requireMath(
            !n.n && y.d === 1n && abs(y.n) <= 128n,
            "Use an integer exponent between −128 and 128.",
          );
          if (y.n === 1n) return a;
          requireMath(!m.n, "Nonlinear expressions are unsupported.");
          requireMath(
            x.n || y.n > 0n,
            "Zero to a nonpositive power is undefined.",
          );
          const power = abs(y.n);
          requireMath(
            BigInt(Math.max(x.n.toString(2).length, x.d.toString(2).length)) *
              power <=
              8192n,
            "Calculation is too large.",
          );
          return constant(
            y.n < 0n
              ? rational(x.d ** power, x.n ** power)
              : rational(x.n ** power, x.d ** power),
          );
        }
      }
    }
  }
}

export function numeric(source: string): number {
  const tree = parseExpression(source.trim().replace(/^(?:x\s*)?=/, ""));
  function value(node: Expr): number {
    let result: number;
    switch (node.kind) {
      case "number":
        return Number(node.text);
      case "pi":
        return Math.PI;
      case "variable":
        throw new MathInputError();
      case "neg":
        return -value(node.arg);
      case "abs":
        return Math.abs(value(node.arg));
      case "root":
        result = Math.sqrt(value(node.arg));
        break;
      case "binary": {
        const a = value(node.left),
          b = value(node.right);
        if (node.op === "/")
          requireMath(b !== 0, "Division by zero is undefined.");
        if (node.op === "^")
          requireMath(
            a !== 0 || b > 0,
            "Zero to a nonpositive power is undefined.",
          );
        result =
          node.op === "+"
            ? a + b
            : node.op === "-"
              ? a - b
              : node.op === "*"
                ? a * b
                : node.op === "/"
                  ? a / b
                  : a ** b;
      }
    }
    requireMath(
      Number.isFinite(result),
      "Calculation is undefined or too large.",
    );
    return result;
  }
  return value(tree);
}

const precedence = (e: Expr) =>
  e.kind === "neg"
    ? 3
    : e.kind !== "binary"
      ? 5
      : e.op === "+" || e.op === "-"
        ? 1
        : e.op === "*" || e.op === "/"
          ? 2
          : 4;
export function latex(e: Expr, min = 0): string {
  let text: string;
  switch (e.kind) {
    case "number":
      text = e.text;
      break;
    case "variable":
      text = e.name;
      break;
    case "pi":
      text = "\\pi";
      break;
    case "neg":
      text = "-" + latex(e.arg, 3);
      break;
    case "root":
      text = "\\sqrt{" + latex(e.arg) + "}";
      break;
    case "abs":
      text = "\\left|" + latex(e.arg) + "\\right|";
      break;
    case "binary": {
      const p = precedence(e);
      if (e.op === "/")
        text = "\\frac{" + latex(e.left) + "}{" + latex(e.right) + "}";
      else if (e.op === "^")
        text = latex(e.left, p + 1) + "^{" + latex(e.right) + "}";
      else
        text =
          latex(e.left, p) +
          (e.op === "*" ? "\\cdot " : e.op) +
          latex(e.right, p + 1);
    }
  }
  return precedence(e) < min ? "\\left(" + text + "\\right)" : text;
}

export function previewMath(source: string): string | null {
  try {
    const sides = source.split("=");
    requireMath(sides.length <= 2);
    return sides
      .map((side, i) =>
        i === 0 && !side.trim() && sides.length === 2
          ? ""
          : latex(parseExpression(side)),
      )
      .join("=");
  } catch {
    return null;
  }
}

export function progressKey(e: Expr): string {
  if (e.kind === "number") {
    const value = decimal(e.text);
    return value.d === 1n ? String(value.n) : String(value.n) + "/" + value.d;
  }
  if (e.kind === "neg" && e.arg.kind === "neg") return progressKey(e.arg.arg);
  if (e.kind !== "binary") return latex(e);
  const left = progressKey(e.left),
    right = progressKey(e.right);
  function constantIs(node: Expr, target: Rational) {
    const value = affine(node);
    return value.coefficient.n === 0n && equalRational(value.constant, target);
  }
  if (e.op === "+" || e.op === "-") {
    if (constantIs(e.right, zero)) return left;
    if (e.op === "+" && constantIs(e.left, zero)) return right;
  }
  if (e.op === "*" || e.op === "/" || e.op === "^") {
    if (constantIs(e.right, one)) return left;
    if (e.op === "*" && constantIs(e.left, one)) return right;
  }
  if (e.op === "/" && e.left.kind === "binary" && e.left.op === "*") {
    const divisor = affine(e.right);
    if (divisor.coefficient.n === 0n && divisor.constant.n !== 0n) {
      if (constantIs(e.left.right, divisor.constant))
        return progressKey(e.left.left);
      if (constantIs(e.left.left, divisor.constant))
        return progressKey(e.left.right);
    }
  }
  if (
    e.op === "-" &&
    e.left.kind === "binary" &&
    e.left.op === "+" &&
    progressKey(e.left.right) === right
  )
    return progressKey(e.left.left);
  if (
    e.op === "+" &&
    e.left.kind === "binary" &&
    e.left.op === "-" &&
    progressKey(e.left.right) === right
  )
    return progressKey(e.left.left);
  const terms =
    e.op === "+" || e.op === "*" ? [left, right].sort() : [left, right];
  return JSON.stringify([e.op, ...terms]);
}

export function equationSignature(left: Expr, right?: Expr) {
  const a = affine(left);
  if (!right) return { kind: "expression" as const, ...a };
  const b = affine(right);
  const c = add(a.constant, neg(b.constant));
  const m = add(a.coefficient, neg(b.coefficient));
  return m.n
    ? { kind: "solution" as const, root: div(neg(c), m) }
    : { kind: c.n ? ("contradiction" as const) : ("identity" as const) };
}
