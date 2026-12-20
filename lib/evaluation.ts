import { DemoProvider } from "./provider";
import { trainingSize } from "./classifier";
import { checkGuidance } from "./safety";

// Fixed regression cases written separately from the training generator.
// -1 means there should be no error. Only authored synthetic examples appear in the review exercise.
const cases: [number, number, string[]][] = [
  [0, 1, ["11(x+4)=60", "11x+4=60", "11x=56"]],
  [0, 2, ["3+4(x-2)=19", "4(x-2)=16", "4x-2=16"]],
  [0, 1, ["5(2x+3)", "10x+3"]],
  [0, 1, ["(x+7)*3", "3x+7"]],
  [1, 1, ["1/4+1/9", "2/13"]],
  [1, 1, ["2/7+1/8", "3/15"]],
  [1, 1, ["\\frac{3}{8}+\\frac{1}{6}", "\\frac{4}{14}"]],
  [1, 2, ["1/3+2/5+0", "1/3+2/5", "3/8"]],
  [2, 1, ["13-(-8)", "13-8"]],
  [2, 1, ["-(-12)", "-12"]],
  [2, 2, ["10+4-(-3)", "14-(-3)", "14-3"]],
  [2, 1, ["-7-(-2)", "-7-2"]],
  [3, 1, ["12+3*5", "15*5"]],
  [3, 1, ["8+4×6", "72"]],
  [3, 2, ["(9+3)-2*5", "12-2*5", "10*5"]],
  [3, 1, ["9+12/3", "21/3"]],
  [4, 1, ["x+12=27", "x=27"]],
  [4, 2, ["3x+4=22", "3x=18", "x=18"]],
  [4, 1, ["7x-5=30", "7x=30"]],
  [4, 1, ["4+x=11", "x=11"]],
  [16, 1, ["12+17", "28"]],
  [16, 1, ["15-9", "7"]],
  [16, 1, ["8*7", "54"]],
  [16, 2, ["(6+4)*5", "10*5", "45"]],
  [-1, -1, ["4(x+7)=36", "4x+28=36", "4x=8"]],
  [-1, -1, ["1/4+1/6", "3/12+2/12", "5/12"]],
  [-1, -1, ["9-(-2)", "9+2"]],
  [-1, -1, ["13+2*4", "13+8"]],
  [-1, -1, ["2x+6=16", "2x=10", "x=5"]],
  [-1, -1, ["11*3", "33"]],
];
export async function evaluate() {
  const engine = new DemoProvider();
  const rows = await Promise.all(
    cases.map(async ([expected, index, work], i) => {
      const result = await engine.inspect(work);
      const predicted = result.index < 0 ? -1 : result.skill;
      const checked =
        result.index >= 0 &&
        checkGuidance(result.skill, result.question, result.hints).passed;
      return {
        deferred: "match" in result && !!result.match?.uncertain,
        caseId: i + 1,
        expected,
        predicted,
        index,
        found: result.index,
        checked,
      };
    }),
  );
  const errors = rows.filter((r) => r.expected >= 0);
  return {
    trainingSize,
    rows,
    correctSteps: rows.filter((r) => r.index === r.found).length,
    labels: errors.filter((r) => !r.deferred && r.predicted === r.expected)
      .length,
    deferred: errors.filter((r) => r.deferred).length,
    errors: errors.length,
    checked: rows.filter((r) => r.checked).length,
    issued: rows.filter((r) => r.found >= 0).length,
  };
}
export type Report = Awaited<ReturnType<typeof evaluate>>;

// Use incomplete work so the exercise never supplies a solved example.
// Deliberately include difficult cases. This subset is not a new benchmark.
export async function reviewDeck() {
  const { rows } = await evaluate();
  return [4, 18, 25, 8, 16, 11].map((id) => {
    const row = rows[id - 1];
    const work = cases[id - 1][2];
    return { ...row, work };
  });
}
