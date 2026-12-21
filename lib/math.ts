import {
  equationSignature,
  equalRational,
  parseExpression,
  MathInputError,
} from "./expression";
export { numeric } from "./expression";
import { more } from "./more";
import { tier } from "./bkt";
export const clean = (s: string) =>
  s
    .replace(/\s|\\left|\\right/g, "")
    .replace(/−/g, "-")
    .replace(/×|\\times|\\cdot/g, "*")
    .replace(/÷|\\div/g, "/")
    .replace(/\\(?:d?frac){([^{}]+)}{([^{}]+)}/g, "(($1)/($2))")
    .replace(/(\d|\)|x)(?=x|\()/g, "$1*");
export const close = (a: number, b: number) => Math.abs(a - b) < 1e-8;
export function signature(line: string) {
  const sides = line.split("=");
  if (sides.length > 2) throw new MathInputError();
  return equationSignature(
    parseExpression(sides[0]),
    sides.length === 2 ? parseExpression(sides[1]) : undefined,
  );
}
export function equivalent(a: string, b: string) {
  return equivalentSignatures(signature(a), signature(b));
}
export function equivalentSignatures(
  left: ReturnType<typeof signature>,
  right: ReturnType<typeof signature>,
) {
  if (left.kind !== right.kind) return false;
  if (left.kind === "solution" && right.kind === "solution")
    return equalRational(left.root, right.root);
  if (left.kind === "expression" && right.kind === "expression")
    return (
      equalRational(left.constant, right.constant) &&
      equalRational(left.coefficient, right.coefficient)
    );
  return true;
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
