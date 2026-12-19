import { PrismaClient } from "@prisma/client";
import { skills } from "./taxonomy";
import { seed } from "./seed";
const hosted = Boolean(
  process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY,
);
const temporary =
  !hosted &&
  (!!process.env.VERCEL || !process.env.DATABASE_URL?.startsWith("file:"));
function cache() {
  return (g.events ??= seed());
}
const g = globalThis as typeof globalThis & {
  db?: PrismaClient;
  events?: ReturnType<typeof seed>;
};
function db() {
  return (g.db ??= new PrismaClient());
}
async function rpc(name: string, args: object) {
  const res = await fetch(process.env.SUPABASE_URL + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      apikey: process.env.SUPABASE_PUBLISHABLE_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw Error();
  return res.status === 204 ? null : res.json();
}
export async function record(code: string, category: number) {
  if (temporary) {
    const id = crypto.randomUUID(),
      events = cache();
    if (events.length >= 5000)
      events.splice(
        events.findIndex((row) => !row.id.startsWith("demo-")),
        1,
      );
    events.push({
      id,
      classCode: code,
      skill: category,
      createdAt: new Date(),
      resolved: false,
    });
    return id;
  }
  return hosted
    ? rpc("record_scan", { code, category })
    : (
        await db().diagnosis.create({
          data: { classCode: code, skill: category },
        })
      ).id;
}
export async function resolve(code: string, token: string) {
  if (temporary) {
    const event = cache().find((e) => e.id === token && e.classCode === code);
    if (event) event.resolved = true;
    return;
  }
  if (hosted) await rpc("resolve_scan", { code, token });
  else
    await db().diagnosis.updateMany({
      where: { id: token, classCode: code },
      data: { resolved: true },
    });
}
export async function analytics(
  code: string,
  walkthrough = false,
  event?: { skill: number; resolved: boolean } | null,
) {
  const days = Array.from({ length: 14 }, (_, i) =>
    new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10),
  );
  const rows: {
    day: string;
    skill: number;
    resolved: boolean;
    total: number;
  }[] = walkthrough
    ? seed().map((e) => ({
        ...e,
        day: e.createdAt.toISOString().slice(0, 10),
        total: 1,
      }))
    : hosted
      ? await rpc("summary", { code })
      : (temporary
          ? cache().filter((e) => e.classCode === code)
          : await db().diagnosis.findMany({
              where: { classCode: code, createdAt: { gte: new Date(days[0]) } },
            })
        ).map((r) => ({
          ...r,
          day: r.createdAt.toISOString().slice(0, 10),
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
    temporary: temporary || walkthrough,
    total,
    rank,
    trend,
    rate: Math.round(
      (count(errors.filter((r) => r.resolved)) * 100) / (count(errors) || 1),
    ),
  };
}
