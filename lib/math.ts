import { more } from "./more";
import { tier } from "./bkt";

export function clean(raw: string) {
  if (/[[\]]/.test(raw)) {
    const stack: string[] = [];
    for (const char of raw) {
      if (char === "(" || char === "[") stack.push(char);
      else if (char === ")" && stack.pop() !== "(") unsupported();
      else if (char === "]" && stack.pop() !== "[") unsupported();
    }
    if (stack.length) unsupported();
  }
  let s = raw
    .replace(/\\(?:left|right|,|;|!|:)|\s/g, "")
    .replace(/[−–]/g, "-")
    .replace(/×|·|\\times|\\cdot/g, "*")
    .replace(/÷|\\div/g, "/")
    .replace(/\\pi/g, "π")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/\[/g, "(")
    .replace(/\]/g, ")");
  // TeX also allows a single digit in place of a braced argument.
  s = s
    .replace(/\\([dt]?frac)(\d)(?=\d|\{)/g, "\\$1{$2}")
    .replace(/\\([dt]?frac)\{([^{}]+)\}(\d)/g, "\\$1{$2}{$3}");
  // Expand inner groups first. Keep fraction parentheses around both operands
  // so a leading minus or a following coefficient cannot change their scope.
  for (let n = 0; n < 20 && s.includes("{"); n++) {
    const next = s
      .replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
      .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
      .replace(/\^\{([^{}]+)\}/g, "^($1)");
    if (next === s) break;
    s = next;
  }
  return s.replace(/([\d)xπ])(?=[x(π√])/g, "$1*");
}

type Ops<T> = {
  number: (raw: string) => T;
  variable: () => T;
  pi: () => T;
  root: (a: T) => T;
  negative: (a: T) => T;
  plus: (a: T, b: T) => T;
  times: (a: T, b: T) => T;
  divide: (a: T, b: T) => T;
  power: (a: T, b: T) => T;
};
function unsupported(): never {
  throw Error("Unsupported math notation");
}

// Both modes use the same grammar. Practice accepts real-valued calculations,
// while worksheet algebra keeps exact rational coefficients throughout.
function parse<T>(raw: string, ops: Ops<T>): T {
  if (raw.length > 1024 || /\d\s+\d/.test(raw)) unsupported();
  const s = clean(raw);
  let i = 0;
  function atom(): T {
    if (s[i] === "-") {
      i++;
      return ops.negative(power());
    }
    if (s[i] === "√") {
      i++;
      return ops.root(atom());
    }
    if (s[i] === "π") {
      i++;
      return ops.pi();
    }
    if (s[i] === "(") {
      i++;
      const v = sum();
      if (s[i++] !== ")") unsupported();
      return v;
    }
    if (s[i] === "x") {
      i++;
      return ops.variable();
    }
    const m = s.slice(i).match(/^(?:\d+(?:\.\d+)?|\.\d+)/);
    if (!m) unsupported();
    i += m[0].length;
    return ops.number(m[0]);
  }
  function power(): T {
    const base = atom();
    if (s[i] !== "^") return base;
    i++;
    return ops.power(base, power());
  }
  function product(): T {
    let n = power();
    while (s[i] === "*" || s[i] === "/") {
      const op = s[i++];
      n = op === "*" ? ops.times(n, power()) : ops.divide(n, power());
    }
    return n;
  }
  function sum(): T {
    let n = product();
    while (s[i] === "+" || s[i] === "-") {
      const op = s[i++];
      const term = product();
      n = ops.plus(n, op === "+" ? term : ops.negative(term));
    }
    return n;
  }
  const value = sum();
  if (i !== s.length) unsupported();
  return value;
}

// (a x + b) / d, reduced with positive d. Bound intermediate integers even
// when a short string contains several right-associative exponentiations.
type Linear = { a: bigint; b: bigint; d: bigint };
const limit = 1n << 768n;
const abs = (x: bigint) => (x < 0n ? -x : x);
function gcd(x: bigint, y: bigint) {
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}
function linear(a: bigint, b: bigint, d = 1n): Linear {
  if (d === 0n) unsupported();
  const divisor = gcd(gcd(abs(a), abs(b)), abs(d)) * (d < 0n ? -1n : 1n);
  a /= divisor;
  b /= divisor;
  d /= divisor;
  if (abs(a) >= limit || abs(b) >= limit || d >= limit) unsupported();
  return { a, b, d };
}
function exactRoot(n: bigint) {
  if (n < 0n) unsupported();
  if (n === 0n) return 0n;
  let r = n;
  for (let next = (r + 1n) / 2n; next < r; next = (r + n / r) / 2n) r = next;
  if (r * r !== n) unsupported();
  return r;
}
const algebra: Ops<Linear> = {
  number(raw) {
    const places = raw.split(".")[1]?.length ?? 0;
    return linear(0n, BigInt(raw.replace(".", "")), 10n ** BigInt(places));
  },
  variable: () => linear(1n, 0n),
  pi: unsupported,
  root(u) {
    if (u.a !== 0n) unsupported();
    return linear(0n, exactRoot(u.b), exactRoot(u.d));
  },
  negative: (u) => linear(-u.a, -u.b, u.d),
  plus: (u, v) =>
    linear(u.a * v.d + v.a * u.d, u.b * v.d + v.b * u.d, u.d * v.d),
  times(u, v) {
    if (u.a !== 0n && v.a !== 0n) unsupported();
    return linear(u.a * v.b + v.a * u.b, u.b * v.b, u.d * v.d);
  },
  divide(u, v) {
    if (v.a !== 0n || v.b === 0n) unsupported();
    return linear(u.a * v.d, u.b * v.d, u.d * v.b);
  },
  power(u, v) {
    if (v.a !== 0n || v.d !== 1n || abs(v.b) > 256n) unsupported();
    if (v.b === 1n) return u;
    if (u.a !== 0n || (v.b === 0n && u.b === 0n)) unsupported();
    const p = abs(v.b);
    return v.b < 0n
      ? linear(0n, u.d ** p, u.b ** p)
      : linear(0n, u.b ** p, u.d ** p);
  },
};

function canonical(line: string) {
  const [lhs, rhs, ...extra] = line.split("=");
  if (extra.length) unsupported();
  const left = parse(lhs, algebra);
  if (rhs === undefined) return { kind: 0, value: left };
  const difference = algebra.plus(left, algebra.negative(parse(rhs, algebra)));
  if (difference.a === 0n) return { kind: 2, value: difference };
  return { kind: 1, value: linear(0n, -difference.b, difference.a) };
}

export function signature(line: string) {
  const {
    kind,
    value: { a, b, d },
  } = canonical(line);
  const constant = Number(b) / Number(d);
  return kind === 0 ? [0, constant, Number(a) / Number(d)] : [kind, constant];
}
export function equivalent(a: string, b: string) {
  const l = canonical(a),
    r = canonical(b);
  return (
    l.kind === r.kind &&
    l.value.a === r.value.a &&
    l.value.b === r.value.b &&
    l.value.d === r.value.d
  );
}

export const close = (a: number, b: number) => Math.abs(a - b) < 1e-8;
function finite(n: number) {
  if (!Number.isFinite(n)) unsupported();
  return n;
}
const arithmetic: Ops<number> = {
  number: (s) => finite(Number(s)),
  variable: unsupported,
  pi: () => Math.PI,
  root: (n) => finite(Math.sqrt(n)),
  negative: (n) => -n,
  plus: (a, b) => finite(a + b),
  times: (a, b) => finite(a * b),
  divide: (a, b) => finite(a / b),
  power: (a, b) => finite(a ** b),
};
export function numeric(raw: string) {
  return parse(raw.trim().replace(/^x\s*=|^=/, ""), arithmetic);
}
export function parameters(p: number, n: number) {
  const t = tier(p);
  return {
    t,
    a: 2 + (n % 5) + (t === "challenge" ? 10 : t === "standard" ? 4 : 0),
    b: 2 + (Math.floor(n / 5) % 4),
  };
}
export function problem(skill: number, p: number, n: number) {
  const { t, a, b } = parameters(p, n),
    c = b + 1;
  if (skill >= 17) {
    const task = more(skill, a, b, t === "challenge");
    return [task.prompt, task.answer] as [string, number];
  }
  const tasks: [string, number][] = [
    [a + "(x+" + b + ")=" + a + "x+\\square", a * b],
    [
      "\\frac{1}{" +
        b +
        "}+\\frac{1}{" +
        c +
        "}=\\frac{\\square}{" +
        b * c +
        "}",
      b + c,
    ],
    [
      a + "-(-" + b + ")" + (t === "challenge" ? "-" + c : ""),
      a + b - (t === "challenge" ? c : 0),
    ],
    [a + "+" + b + "\\times " + c, a + b * c],
    ["x+" + b + "=" + a + "\\quad x=\\square", a - b],
    [a + "x+" + b + "x+1=\\square x+1", a + b],
    ["x^{" + a + "}x^{" + b + "}=x^{\\square}", a + b],
    [a + "\\div\\frac{1}{" + b + "}", a * b],
    [a + ".3+0.0" + b, a + 0.3 + b / 100],
    [a + "\\%\\text{ of }" + b * 100, a * b],
    ["(x+" + a + ")^2=x^2+\\square x+" + a * a, 2 * a],
    [
      "\\frac{" +
        a +
        "}{" +
        b +
        "}\\times\\frac{" +
        c +
        "}{7}=\\frac{\\square}{" +
        b * 7 +
        "}",
      a * c,
    ],
    ["|{-" + a + "}|+" + b, a + b],
    ["\\operatorname{mean}(" + a + "," + b + ")", (a + b) / 2],
    ["1:" + b + "=" + a + ":\\square", a * b],
    ["\\text{Area of a }" + a + "\\times " + b + "\\text{ rectangle}", a * b],
    [a + "+" + b, a + b],
  ];
  return tasks[skill];
}
