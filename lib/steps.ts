import { equivalent, signature } from "./math";
import {
  MathInputError,
  parseExpression,
  progressKey,
  type Expr,
} from "./expression";

export function splitStep(line: string) {
  const sides = line.split("=");
  if (sides.length > 2) throw new MathInputError();
  return sides.map(parseExpression);
}

export function variableNames(tree: Expr): string[] {
  if (tree.kind === "variable") return [tree.name];
  if (tree.kind === "binary")
    return [...variableNames(tree.left), ...variableNames(tree.right)];
  return "arg" in tree ? variableNames(tree.arg) : [];
}

// Keep original formatting and expressions for evidence and misconception features.
export function stepReader() {
  let variable = "";
  let previous = "";
  return (source: string) => {
    const before = previous;
    let line = source.trim();
    if (before && !before.includes("=")) line = line.replace(/^=/, "");
    const trees = splitStep(line);
    for (const name of trees.flatMap(variableNames)) {
      if (variable && name !== variable)
        throw new MathInputError("Use one variable throughout.");
      variable = name;
    }
    if (
      trees.length === 2 &&
      !trees.some((tree) => variableNames(tree).length)
    ) {
      const [left, right] = line.split("=");
      const valid =
        equivalent(left, right) && (!before || equivalent(before, left));
      previous = right;
      return { valid, before: before || left, current: right, line };
    }
    const sig = signature(line);
    const valid =
      sig.kind !== "contradiction" && (!before || equivalent(before, line));
    previous = line;
    return { valid, before: before || line, current: line, line };
  };
}

export function verifyCorrection(work: string[], fix: string): boolean {
  try {
    if (!work.length) return false;
    const failed = stepReader();
    if (
      !work.slice(0, -1).every((line) => failed(line).valid) ||
      failed(work.at(-1)!).valid
    )
      return false;
    const read = stepReader();
    const prefix = work.slice(0, -1);
    prefix.forEach(read);
    const repair = read(fix);
    if (!repair.valid) return false;
    const key = (line: string) => splitStep(line).map(progressKey);
    const repaired = key(repair.line);
    if (
      repaired.length === 2 &&
      repaired[0] === repaired[1] &&
      repaired[0].startsWith("[")
    )
      return false;
    if (!prefix.length) {
      const original = key(work[0]);
      return (
        repaired.length === 2 &&
        original[0] === repaired[0] &&
        repaired[0] !== repaired[1] &&
        signature(repair.line).kind === "identity"
      );
    }
    const previous = key(repair.before);
    if (previous.length === 2)
      return (
        JSON.stringify([...previous].sort()) !==
        JSON.stringify([...repaired].sort())
      );
    return previous[0] !== progressKey(parseExpression(repair.current));
  } catch {
    return false;
  }
}
