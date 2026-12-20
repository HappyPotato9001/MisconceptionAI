import { evaluate } from "../../../lib/evaluation";
import { checkGuidance } from "../../../lib/safety";
import { z } from "zod";
import { DemoProvider, provider } from "../../../lib/provider";
import { practiceSkills } from "../../../lib/catalog";
import { skills } from "../../../lib/taxonomy";
import { record, resolve, analytics } from "../../../lib/db";
import { update, tier } from "../../../lib/bkt";
import { analogous, checkSteps } from "../../../lib/practice";
import { problem, close, numeric } from "../../../lib/math";
const line = z.string().trim().min(1).max(200);
const work = z.array(line).min(1).max(20);
const practice = {
  skill: z
    .int()
    .min(0)
    .max(practiceSkills.length - 1),
  p: z.number().min(0).max(1),
};
const json = Response.json.bind(Response);
export async function POST(req: Request) {
  try {
    const {
      classCode: code,
      judge,
      event,
      ...body
    } = z
      .object({
        event: z
          .object({
            skill: z
              .int()
              .min(0)
              .max(skills.length - 1),
            resolved: z.boolean(),
          })
          .nullish()
          .catch(null),
        judge: z.boolean().default(false),
        classCode: z.string().regex(/^[A-Z0-9-]{1,20}$/),
      })
      .passthrough()
      .parse(await req.json());
    const engine = judge ? new DemoProvider() : provider;
    const path = new URL(req.url).pathname.slice(5);
    switch (path) {
      case "evaluate":
        return json(await evaluate());
      case "scan": {
        const { image } = z
          .strictObject({
            image: z
              .string()
              .max(3600000)
              .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/),
          })
          .parse(body);
        return json({ lines: await engine.scan(image) });
      }
      case "diagnose": {
        const data = z.strictObject({ work }).parse(body);
        const result = await engine.inspect(data.work);
        return json({
          ...result,
          ...checkGuidance(result.skill, result.question, result.hints),
          id:
            judge || ("match" in result && result.match?.uncertain)
              ? crypto.randomUUID()
              : await record(code, result.index < 0 ? -1 : result.skill),
        });
      }
      case "verify-step": {
        const data = z
          .strictObject({ work, fix: line, id: z.uuid() })
          .parse(body);
        const valid = await engine.verify(data.work, data.fix);
        if (valid && !judge) await resolve(code, data.id);
        return json({ valid });
      }
      case "practice/generate": {
        const { skill, p, previous } = z
          .strictObject({ ...practice, previous: line.optional() })
          .parse(body);
        let n = judge && !previous ? 6 : Math.floor(Math.random() * 10000);
        for (let i = 0; i < 20 && problem(skill, p, n)[0] === previous; i++)
          n = (n + 1) % 10000;
        return json({ n, latex: problem(skill, p, n)[0], tier: tier(p) });
      }
      case "practice/submit": {
        const { skill, p, n, answer, start, steps, misses } = z
          .strictObject({
            ...practice,
            start: practice.p,
            n: z.int().min(0).max(9999),
            answer: z.union([line, z.number()]),
            steps: z.array(z.string().trim().max(200)).max(3).default([]),
            misses: z.int().nonnegative().default(0),
          })
          .parse(body);
        let value: number;
        try {
          value = numeric(String(answer));
        } catch {
          return json(
            {
              error:
                "Enter one number or calculation. Check parentheses and denominators.",
            },
            { status: 422 },
          );
        }
        const index = await checkSteps(skill, start, n, steps, judge);
        const ok = index < 0 && close(problem(skill, start, n)[1], value);
        return json({
          ok,
          index,
          example: !ok && misses >= 1 ? analogous(skill, start, n) : undefined,
          p: update(p, ok),
          feedback: ok
            ? "Nice reasoning! Try another."
            : practiceSkills[skill][1],
        });
      }
      case "teacher/analytics":
        return json(await analytics(code, judge, event));
      case "teacher/warmup": {
        const { rank } = await analytics(code, judge, event);
        return json({
          items: rank.slice(0, 2).map(({ skill }) => ({
            latex: problem(skill, 0.55, Math.floor(Math.random() * 100))[0],
            question: skills[skill][1],
          })),
        });
      }
      default:
        return json({}, { status: 404 });
    }
  } catch (e) {
    return json(
      {
        error:
          e instanceof z.ZodError
            ? "Check your submission."
            : e instanceof Error && e.message.startsWith("Demo supports")
              ? e.message
              : "Could not process this request. Please retry.",
      },
      { status: 400 },
    );
  }
}
