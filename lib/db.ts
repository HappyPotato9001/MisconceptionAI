import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { ApiError, type Member } from "./access";
import { skills } from "./taxonomy";
import { seed } from "./seed";

export const UNCLASSIFIED = -2;
const hosted = Boolean(
  process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY,
);
export const durableClassrooms =
  hosted ||
  (!process.env.VERCEL &&
    !process.env.SUPABASE_URL &&
    !!process.env.DATABASE_URL?.startsWith("file:"));
const g = globalThis as typeof globalThis & { db?: PrismaClient };
const db = () => (g.db ??= new PrismaClient());
function requireStorage() {
  if (!durableClassrooms)
    throw new ApiError(503, "Durable classroom storage is unavailable.");
}
async function rpc(name: string, args: object) {
  const key = process.env.SUPABASE_SECRET_KEY!;
  const res = await fetch(process.env.SUPABASE_URL + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
    },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok)
    throw new ApiError(503, "Classroom storage is temporarily unavailable.");
  return res.status === 204 ? null : res.json();
}

export async function record(
  member: Member,
  category: number,
  proof: string,
  submission: string,
) {
  requireStorage();
  return hosted
    ? z
        .uuid()
        .parse(
          await rpc("class_record", {
            room_code: member.room,
            owner_id: member.member,
            category,
            work_proof: proof,
            submission_key: submission,
          }),
        )
    : (
        await db().diagnosis.upsert({
          where: { submission },
          // Repeat verification refreshes the category while preserving the
          // event identity and any completed correction.
          update: { skill: category },
          create: {
            classCode: member.room,
            skill: category,
            ownerId: member.member,
            proof,
            submission,
          },
        })
      ).id;
}
export async function resolve(member: Member, id: string, proof: string) {
  requireStorage();
  if (hosted)
    return z
      .boolean()
      .parse(
        await rpc("class_resolve", {
          room_code: member.room,
          owner_id: member.member,
          event_id: id,
          work_proof: proof,
        }),
      );
  const result = await db().diagnosis.updateMany({
    where: {
      id,
      classCode: member.room,
      ownerId: member.member,
      proof,
      skill: { not: -1 },
    },
    data: { resolved: true },
  });
  return result.count === 1;
}

export async function reserveAi(
  member: Member,
  cost: number,
  now = Date.now(),
  paid = true,
) {
  requireStorage();
  const namespace = paid ? "ai/" : "report/";
  const person = namespace + member.room + "/" + member.member;
  const limits = [
    {
      key: namespace + "global/day",
      window: Math.floor(now / 86400000),
      cap: paid ? 120 : 2000,
    },
    {
      key: person + "/day",
      window: Math.floor(now / 86400000),
      cap: paid ? 24 : 50,
    },
    {
      key: person + "/minute",
      window: Math.floor(now / 60000),
      cap: paid ? 6 : 12,
    },
  ];
  if (hosted) {
    if (!z.boolean().parse(await rpc("class_reserve_ai", { limits, cost })))
      throw new ApiError(429, "AI request limit reached. Try again later.", 60);
    return;
  }
  await db().$transaction(async (tx) => {
    for (const limit of limits) {
      const changed =
        await tx.$executeRaw`INSERT INTO "RequestBudget" ("key","window","used")
        VALUES (${limit.key},${limit.window},${cost})
        ON CONFLICT ("key") DO UPDATE SET "window"=excluded."window",
          "used"=CASE WHEN "RequestBudget"."window"=excluded."window" THEN "RequestBudget"."used"+excluded."used" ELSE excluded."used" END
        WHERE "RequestBudget"."window"<excluded."window" OR
          ("RequestBudget"."window"=excluded."window" AND "RequestBudget"."used"+excluded."used"<=${limit.cap})`;
      if (!changed)
        throw new ApiError(
          429,
          "AI request limit reached. Try again later.",
          60,
        );
    }
  });
}

const row = z.object({
  day: z.string(),
  skill: z
    .int()
    .min(-2)
    .max(skills.length - 1),
  resolved: z.boolean(),
  total: z.int().nonnegative(),
});
export async function analytics(
  code: string,
  walkthrough = false,
  event?: { skill: number; resolved: boolean } | null,
) {
  const days = Array.from({ length: 14 }, (_, i) =>
    new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10),
  );
  const demo = walkthrough || code === "DEMO";
  if (!demo) requireStorage();
  const rows: z.infer<typeof row>[] = demo
    ? seed().map((e) => ({
        ...e,
        day: e.createdAt.toISOString().slice(0, 10),
        total: 1,
      }))
    : hosted
      ? z.array(row).parse(await rpc("class_summary", { room_code: code }))
      : (
          await db().diagnosis.findMany({
            where: {
              classCode: code,
              ownerId: { not: null },
              createdAt: { gte: new Date(days[0]) },
            },
          })
        ).map((e) => ({
          ...e,
          day: e.createdAt.toISOString().slice(0, 10),
          total: 1,
        }));
  if (walkthrough && event) rows.push({ ...event, day: days[13], total: 1 });
  const week = rows.filter((r) => r.day >= days[7]);
  const count = (rs: typeof rows) => rs.reduce((s, r) => s + r.total, 0);
  const total = count(week),
    errors = week.filter((r) => r.skill >= 0);
  const rank = skills
    .map(([name], skill) => {
      const n = count(week.filter((r) => r.skill === skill));
      return { name, skill, n, pct: Math.round((100 * n) / (total || 1)) };
    })
    .filter((r) => r.n)
    .sort((a, b) => b.n - a.n);
  const trend = days.map((day) => {
    const rs = rows.filter((r) => r.day === day);
    return {
      day: day.slice(5),
      ...Object.fromEntries(
        rank
          .slice(0, 3)
          .map((r) => [
            r.name,
            Math.round(
              (100 * count(rs.filter((x) => x.skill === r.skill))) /
                (count(rs) || 1),
            ),
          ]),
      ),
    };
  });
  return {
    sampleEvent: walkthrough ? event : null,
    temporary: demo,
    unclassified: count(week.filter((r) => r.skill === UNCLASSIFIED)),
    total,
    rank,
    trend,
    rate: Math.round(
      (count(errors.filter((r) => r.resolved)) * 100) / (count(errors) || 1),
    ),
  };
}
