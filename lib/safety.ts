import { skills } from "./taxonomy";
import { spanish } from "./spanish";
const codes = [
  "DISTRIBUTION",
  "FRACTION-ADD",
  "NEGATIVE-SIGN",
  "ORDER",
  "BALANCE",
  "LIKE-TERMS",
  "EXPONENT",
  "FRACTION-DIV",
  "DECIMALS",
  "PERCENT",
  "BINOMIAL",
  "FRACTION-MULT",
  "ABSOLUTE",
  "MEAN",
  "RATIO",
  "AREA",
  "ARITHMETIC",
];
export function checkGuidance(
  skill: number,
  question: string,
  hints: string[],
) {
  const row = skills[skill];
  if (
    !row ||
    !codes[skill] ||
    !spanish[skill] ||
    ![row[1], "Take another look. " + row[1]].includes(question) ||
    hints.length !== 3 ||
    !hints.every((h, i) => h === row[i + 2])
  )
    throw Error("Unapproved guidance");
  if (
    [question, ...hints, ...spanish[skill].slice(1)].some((s) =>
      /[0-9=\\]/.test(s),
    )
  )
    throw Error("Numeric solution blocked");
  return { taxonomyId: "MC-" + codes[skill], passed: true };
}
