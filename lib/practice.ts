import { problem, parameters, close, numeric, equivalent } from "./math";
import { practiceSkills as skills } from "./catalog";
import { more } from "./more";
import { provider } from "./provider";
export type Example = { prompt: string; steps: string[]; trap: string };
export type Attempt = {
  ok: boolean;
  p: number;
  feedback: string;
  index: number;
  example?: Example;
};
export type Task = { n: number; latex: string; tier: string; start: number };
export function analogous(skill: number, p: number, n: number): Example {
  const [original, target] = problem(skill, p, n);
  for (let j = 1; j <= 20; j++) {
    const k = (n + 7 * j) % 20;
    const [prompt, result] = problem(skill, p, k);
    if (prompt === original || close(target, result)) continue;
    const { a, b, t } = parameters(p, k),
      c = b + 1;
    const steps =
      skill >= 17
        ? more(skill, a, b, t === "challenge").steps
        : [
            [a + "\\cdot x+" + a + "\\cdot " + b, a + "x+" + result],
            [
              "\\frac{" +
                c +
                "}{" +
                b * c +
                "}+\\frac{" +
                b +
                "}{" +
                b * c +
                "}",
              "\\frac{" + result + "}{" + b * c + "}",
            ],
            [a + "+" + b + (t === "challenge" ? "-" + c : ""), String(result)],
            [a + "+" + b * c, String(result)],
            ["x+" + b + "-" + b + "=" + a + "-" + b, "x=" + result],
            ["(" + a + "+" + b + ")x+1", result + "x+1"],
            ["x^{" + a + "+" + b + "}", "x^{" + result + "}"],
            [a + "\\times " + b, String(result)],
            [a + ".30+0.0" + b, result.toFixed(2)],
            ["\\frac{" + a + "}{100}\\times " + b * 100, String(result)],
            [
              "x^2+" + a + "x+" + a + "x+" + a * a,
              "x^2+" + result + "x+" + a * a,
            ],
            [
              "\\frac{" + a + "\\times " + c + "}{" + b + "\\times7}",
              "\\frac{" + result + "}{" + b * 7 + "}",
            ],
            [a + "+" + b, String(result)],
            ["\\frac{" + a + "+" + b + "}{2}", String(result)],
            ["1\\times " + a + ":" + b + "\\times " + a, a + ":" + result],
            [a + "\\times " + b, result + "\\text{ square units}"],
            [a + "+1+" + (b - 1), String(result)],
          ][skill];
    return {
      prompt,
      steps,
      trap:
        skills[skill][0] + " · " + skills[skill][2] + " " + skills[skill][3],
    };
  }
  throw Error("No distinct example");
}
export async function checkSteps(
  skill: number,
  p: number,
  n: number,
  steps: string[],
  judge = false,
) {
  const populated = steps.flatMap((line, i) => (line.trim() ? [i] : []));
  if (!populated.length) return -1;
  const [prompt, target] = problem(skill, p, n);
  if (!judge && process.env.AI_API_KEY) {
    const index = await provider.practiceIndex(
      prompt,
      populated.map((i) => steps[i]),
    );
    return index < 0 ? -1 : populated[index];
  }
  // Demo scratch lines are successive expressions for the requested value.
  for (const i of populated) {
    const line = steps[i];
    try {
      if (
        skill === 0 &&
        !line.includes("=") &&
        line.includes("x") &&
        equivalent(line, prompt.split("=")[0])
      )
        continue;
      if (line.includes("x") && line.includes("=")) {
        if (
          !equivalent(line, "x=" + target) &&
          !(
            skill === 0 &&
            equivalent(line.split("=")[0], line.split("=")[1]) &&
            equivalent(line.split("=")[0], prompt.split("=")[0])
          )
        )
          return i;
      } else if (!line.split("=").every((part) => close(numeric(part), target)))
        return i;
    } catch {
      return i;
    }
  }
  return -1;
}
