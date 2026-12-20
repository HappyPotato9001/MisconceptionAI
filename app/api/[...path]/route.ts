import { evaluate } from "../../../lib/evaluation";
import { checkGuidance } from "../../../lib/safety";
import { z } from "zod";
import { DemoProvider, provider } from "../../../lib/provider";
import { practiceSkills } from "../../../lib/catalog";
import { skills } from "../../../lib/taxonomy";
import {
  record,
  resolve,
  analytics,
  durableClassrooms,
  reserveAi,
  UNCLASSIFIED,
} from "../../../lib/db";
import { update, tier } from "../../../lib/bkt";
import { analogous, checkSteps } from "../../../lib/practice";
import { problem, close, numeric } from "../../../lib/math";
import { MathInputError } from "../../../lib/expression";
import {
  ApiError,
  classCode,
  joinClassroom,
  memberFor,
  publicMember,
  readJson,
  requireMember,
  sameOrigin,
  sessionCookie,
  workProof,
} from "../../../lib/access";
const line = z.string().trim().min(1).max(200);
const work = z.array(line).min(1).max(20);
const practice = {
  skill: z
    .int()
    .min(0)
    .max(practiceSkills.length - 1),
  p: z.number().min(0).max(1),
};
const json = (data: unknown, options?: ResponseInit) =>
  Response.json(data, {
    ...options,
    headers: { "Cache-Control": "no-store", ...options?.headers },
  });
function input<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError(400, "Check your submission.");
  return parsed.data;
}
export async function GET(req: Request) {
  if (new URL(req.url).pathname !== "/api/classroom/session")
    return json({}, { status: 404 });
  try {
    return json({
      member: publicMember(memberFor(req)),
      connected: Boolean(process.env.AI_API_KEY) && durableClassrooms,
    });
  } catch {
    return json(
      { error: "Classroom service is unavailable." },
      { status: 503 },
    );
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const path = new URL(req.url).pathname.slice(5);
    const payload = await readJson(req, path === "scan" ? 3_601_024 : 32_768);
    if (path === "classroom/leave")
      return json(
        { ok: true },
        { headers: { "Set-Cookie": sessionCookie(req) } },
      );
    if (path === "classroom/join") {
      const { room, credential } = input(
        z.strictObject({
          room: classCode,
          credential: z.string().regex(/^[a-zA-Z0-9_-]{43}$/),
        }),
        payload,
      );
      if (!durableClassrooms)
        throw new ApiError(503, "Durable classroom storage is unavailable.");
      return json(
        { ok: true },
        {
          headers: {
            "Set-Cookie": sessionCookie(req, joinClassroom(room, credential)),
          },
        },
      );
    }
    const {
      classCode: code,
      judge,
      event,
      ...body
    } = input(
      z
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
          classCode,
        })
        .passthrough(),
      payload,
    );
    const member =
      judge || code === "DEMO" || path === "evaluate"
        ? null
        : requireMember(req, code, path.startsWith("teacher/"));
    const connected = Boolean(member && process.env.AI_API_KEY);
    const engine = connected ? provider : new DemoProvider();
    switch (path) {
      case "evaluate":
        return json(await evaluate());
      case "scan": {
        const { image } = input(
          z.strictObject({
            image: z
              .string()
              .max(3600000)
              .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/),
          }),
          body,
        );
        if (member && connected) await reserveAi(member, 1);
        return json({ lines: await engine.scan(image) });
      }
      case "diagnose": {
        const data = input(z.strictObject({ work }), body);
        if (member) await reserveAi(member, 1, Date.now(), connected);
        const result = await engine.inspect(data.work);
        const prefix =
          result.index < 0 ? data.work : data.work.slice(0, result.index + 1);
        const day = new Date().toISOString().slice(0, 10);
        return json({
          ...result,
          ...checkGuidance(result.skill, result.question, result.hints),
          id: member
            ? await record(
                member,
                result.index < 0
                  ? -1
                  : result.uncertain
                    ? UNCLASSIFIED
                    : result.skill,
                workProof(member, prefix),
                workProof(member, [day, ...prefix]),
              )
            : crypto.randomUUID(),
        });
      }
      case "verify-step": {
        const data = input(
          z.strictObject({ work, fix: line, id: z.uuid() }),
          body,
        );
        const valid = await engine.verify(data.work, data.fix);
        if (
          valid &&
          member &&
          !(await resolve(member, data.id, workProof(member, data.work)))
        )
          throw new ApiError(
            409,
            "This correction no longer matches a recorded diagnosis.",
          );
        return json({ valid });
      }
      case "practice/generate": {
        const { skill, p, previous } = input(
          z.strictObject({ ...practice, previous: line.optional() }),
          body,
        );
        let n = judge && !previous ? 6 : Math.floor(Math.random() * 10000);
        for (let i = 0; i < 20 && problem(skill, p, n)[0] === previous; i++)
          n = (n + 1) % 10000;
        return json({ n, latex: problem(skill, p, n)[0], tier: tier(p) });
      }
      case "practice/submit": {
        const { skill, p, n, answer, start, steps, misses } = input(
          z.strictObject({
            ...practice,
            start: practice.p,
            n: z.int().min(0).max(9999),
            answer: z.union([line, z.number()]),
            steps: z.array(z.string().trim().max(200)).max(3).default([]),
            misses: z.int().nonnegative().default(0),
          }),
          body,
        );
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
        if (member && connected && steps.some(Boolean))
          await reserveAi(member, 1);
        const index = await checkSteps(skill, start, n, steps, !connected);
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
        return json(await analytics(code, judge, judge ? event : null));
      case "teacher/warmup": {
        const { rank } = await analytics(code, judge, judge ? event : null);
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
    if (e instanceof MathInputError)
      return json({ error: e.message }, { status: 422 });
    if (e instanceof ApiError)
      return json(
        { error: e.message },
        {
          status: e.status,
          headers: e.retryAfter
            ? { "Retry-After": String(e.retryAfter) }
            : undefined,
        },
      );
    if (e instanceof Error && ["TimeoutError", "AbortError"].includes(e.name))
      return json(
        { error: "The service timed out. Please retry." },
        { status: 504 },
      );
    return json(
      { error: "The service is temporarily unavailable. Please retry." },
      { status: 503 },
    );
  }
}
