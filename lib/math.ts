import { tier } from "./bkt";
export const clean = (s: string) =>
  s
    .replace(/\s|\\left|\\right/g, "")
    .replace(/−/g, "-")
    .replace(/×|\\times|\\cdot/g, "*")
    .replace(/÷|\\div/g, "/")
    .replace(/\\(?:d?frac){([^{}]+)}{([^{}]+)}/g, "(($1)/($2))")
    .replace(/(\d|\)|x)(?=x|\()/g, "$1*");
function value(raw: string, x: number) {
  let s = clean(raw),
    i = 0;
  function atom(): number {
    if (s[i] === "-") {
      i++;
      return -atom();
    }
    if (s[i] === "(") {
      i++;
      let n = sum();
      if (s[i++] !== ")") throw Error();
      return n;
    }
    if (s[i] === "x") {
      i++;
      return x;
    }
    const m = s.slice(i).match(/^\d+(?:\.\d+)?/);
    if (!m) throw Error();
    i += m[0].length;
    return +m[0];
  }
  function product() {
    let n = atom();
    while (s[i] === "*" || s[i] === "/") {
      let op = s[i++];
      n = op === "*" ? n * atom() : n / atom();
    }
    return n;
  }
  function sum() {
    let n = product();
    while (s[i] === "+" || s[i] === "-") {
      let op = s[i++];
      n += op === "+" ? product() : -product();
    }
    return n;
  }
  const n = sum();
  if (i !== s.length || !Number.isFinite(n)) throw Error();
  return n;
}
export const close = (a: number, b: number) => Math.abs(a - b) < 1e-8;
export function signature(line: string) {
  let [a, b, ...rest] = line.split("=");
  if (rest.length || b === "" || /\/[^(]*x|\/\(.*x/.test(clean(line)))
    throw Error();
  const f = (x: number) => value(a, x) - (b ? value(b, x) : 0);
  let c = f(0),
    m = f(1) - c;
  if (!close(f(2), c + 2 * m) || !close(f(-3), c - 3 * m)) throw Error();
  if (b) {
    if (!m) return [2, c];
    return [1, -c / m];
  }
  return [0, c, m];
}
export function equivalent(a: string, b: string) {
  let l = signature(a),
    r = signature(b);
  return l.length === r.length && l.every((n, i) => close(n, r[i]));
}
export function problem(skill: number, p: number, n: number) {
  const t = tier(p),
    a = 2 + (n % 5) + (t === "challenge" ? 10 : t === "standard" ? 4 : 0),
    b = 2 + (Math.floor(n / 5) % 4),
    c = b + 1;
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
