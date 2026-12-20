import { DemoProvider } from "./provider";
import { checkGuidance } from "./safety";

type Pair = [string, string, string, string, number, number];
function pairs(i: number): Pair[] {
  const a = 4 + (i % 4),
    b = 5 + (i % 3),
    n = 8 + i,
    c = 2 + (i % 3);
  return [
    [`${a}(x+${b})=${a * n}`, `${a}x=${a * n}`, `x+${b}=${n}`, `x=${n}`, 0, 4],
    [`${n}-(-${c})+3`, `${n}-${c}+3`, `${n + c}+3`, String(n - c + 3), 2, 16],
    [
      `${a}+3*${c}`,
      `${a + 3}*${c}`,
      `${a}+${3 * c}`,
      String((a + 3) * c),
      3,
      16,
    ],
  ];
}
export async function comparison() {
  const engine = new DemoProvider();
  const cases = await Promise.all(
    Array.from({ length: 8 }, (_, i) => pairs(i))
      .flat()
      .map(async ([start, left, right, end, s, t], i) => {
        const paths = await Promise.all(
          [left, right].map(async (mid, j) => {
            const work = [start, mid, end];
            const r = await engine.inspect(work);
            const deferred = "match" in r && !!r.match?.uncertain;
            const safe = checkGuidance(r.skill, r.question, r.hints).passed;
            return {
              work,
              index: r.index,
              skill: r.skill,
              question: safe ? r.question : null,
              correct:
                !deferred && r.index === j + 1 && r.skill === (j ? t : s),
            };
          }),
        );
        return i % 2 ? paths.reverse() : paths;
      }),
  );
  return { cases, matched: cases.flat().filter((r) => r.correct).length };
}
