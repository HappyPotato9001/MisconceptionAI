import { z } from "zod";
import { provider, skillId, DemoProvider } from "../../../lib/provider";
import { skills } from "../../../lib/taxonomy";
import { record, resolve, analytics } from "../../../lib/db";
import { update, tier } from "../../../lib/bkt";
import { problem, close } from "../../../lib/math";
const line = z.string().trim().min(1).max(200);
const work = z.array(line).min(1).max(20);
const practice = { skill: skillId, p: z.number().min(0).max(1) };
const json = Response.json.bind(Response);
export async function POST(req: Request) {
  try {
    const { classCode: code, ...body } = z
      .object({ classCode: z.string().regex(/^[A-Z0-9-]{1,20}$/) })
      .passthrough()
      .parse(await req.json());
    const path = new URL(req.url).pathname.slice(5);
    switch (path) {
      case "scan": {
        const { image } = z
          .strictObject({
            image: z
              .string()
              .max(3600000)
              .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/),
          })
          .parse(body);
        return json({ lines: await provider.scan(image) });
      }
      case "diagnose": {
        const data = z.strictObject({ work }).parse(body);
        const result = await provider.inspect(data.work);
        return json({
          ...result,
          id: await record(code, result.index < 0 ? -1 : result.skill),
        });
      }
      case "verify-step": {
        const data = z
          .strictObject({ work, fix: line, id: z.uuid() })
          .parse(body);
        const valid = await provider.verify(data.work, data.fix);
        if (valid) await resolve(code, data.id);
        return json({ valid });
      }
      case "practice/generate": {
        const { skill, p } = z.strictObject(practice).parse(body);
        const n = Math.floor(Math.random() * 10000);
        return json({ n, latex: problem(skill, p, n)[0], tier: tier(p) });
      }
      case "practice/submit": {
        const { skill, p, n, answer, start } = z
          .strictObject({
            ...practice,
            start: practice.p,
            n: z.int().min(0).max(9999),
            answer: z.number(),
          })
          .parse(body);
        const ok = close(problem(skill, start, n)[1], answer);
        return json({
          ok,
          p: update(p, ok),
          feedback: ok ? "Nice reasoning! Try another." : skills[skill][1],
        });
      }
      case "teacher/analytics":
        return json(await analytics(code));
      case "teacher/warmup": {
        const { rank } = await analytics(code);
        return json({
          items: rank
            .slice(0, 2)
            .map(({ skill }) => ({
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
