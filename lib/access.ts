import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { previewMath } from "./expression";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}

export const classCode = z.string().regex(/^[A-Z0-9-]{1,20}$/);
const entries = z
  .array(
    z.strictObject({
      room: classCode.refine((room) => room !== "DEMO"),
      member: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
      role: z.enum(["student", "teacher"]),
      digest: z.string().regex(/^[a-f0-9]{64}$/),
    }),
  )
  .max(5000);
export type Member = z.infer<typeof entries>[number];
const cookie = "misconception_member";
const lifetime = 8 * 60 * 60;
let rosterSource: string | undefined;
let roster: Member[] = [];
function members() {
  const source = process.env.CLASSROOM_MEMBERS_JSON;
  if (source === rosterSource) return roster;
  const list = entries.parse(JSON.parse(source || "[]"));
  if (
    new Set(list.map((m) => m.digest)).size !== list.length ||
    new Set(list.map((m) => m.room + "/" + m.member)).size !== list.length
  )
    throw new Error("Duplicate membership configuration");
  roster = list;
  rosterSource = source;
  return roster;
}
function secret() {
  const value = process.env.CLASSROOM_SESSION_SECRET;
  if (!value || !/^[A-Za-z0-9_-]{43,}$/.test(value))
    throw new ApiError(503, "Classroom service is unavailable.");
  return value;
}
function equalText(a: string, b: string) {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
function sign(label: string, payload: string) {
  return createHmac("sha256", secret())
    .update(label)
    .update("\0")
    .update(payload)
    .digest("base64url");
}
const sessionData = z.tuple([classCode, z.string(), z.string(), z.int()]);
export function joinClassroom(room: string, credential: string) {
  const digest = createHash("sha256").update(credential).digest("hex");
  const member = members().find(
    (m) => m.room === room && equalText(m.digest, digest),
  );
  if (!member) throw new ApiError(403, "This classroom credential is invalid.");
  const data = Buffer.from(
    JSON.stringify([
      room,
      member.member,
      digest,
      Math.floor(Date.now() / 1000) + lifetime,
    ]),
  ).toString("base64url");
  return data + "." + sign("session", data);
}
export function sessionCookie(req: Request, value?: string) {
  const url = new URL(req.url);
  const authority = req.headers.get("host") ?? url.host;
  const loopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(authority);
  const secure =
    url.protocol === "https:" ||
    process.env.APP_ORIGIN?.startsWith("https://") ||
    process.env.VERCEL ||
    !loopback;
  return (
    cookie +
    "=" +
    (value ?? "") +
    "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
    (value ? lifetime : 0) +
    (secure ? "; Secure" : "")
  );
}
export function memberFor(req: Request): Member | null {
  const token = req.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((value) => value.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  if (!token || token.length > 1000) return null;
  const [data, signature, extra] = token.split(".");
  if (
    !data ||
    !signature ||
    extra ||
    !equalText(signature, sign("session", data))
  )
    return null;
  try {
    const [room, id, digest, expires] = sessionData.parse(
      JSON.parse(Buffer.from(data, "base64url").toString()),
    );
    if (expires <= Math.floor(Date.now() / 1000)) return null;
    return (
      members().find(
        (m) =>
          m.room === room && m.member === id && equalText(m.digest, digest),
      ) ?? null
    );
  } catch {
    return null;
  }
}
export function requireMember(req: Request, room: string, teacher = false) {
  const member = memberFor(req);
  if (!member)
    throw new ApiError(
      401,
      "Join this classroom with your membership credential.",
    );
  if (member.room !== room || (teacher && member.role !== "teacher"))
    throw new ApiError(
      403,
      "You do not have permission for this classroom action.",
    );
  return member;
}
export function publicMember(member: Member | null) {
  return member
    ? {
        room: member.room,
        scope: sign("progress", member.room + "/" + member.member),
        role: member.role,
      }
    : null;
}
export function workProof(member: Member, work: string[]) {
  return sign(
    "diagnosis",
    JSON.stringify([
      member.room,
      member.member,
      work.map((line) => previewMath(line) ?? line),
    ]),
  );
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  const url = new URL(req.url);
  // Next may canonicalize its internal URL to localhost while the browser uses
  // 127.0.0.1 or a public hostname. Compare the actual request authority.
  const expected = process.env.APP_ORIGIN ||
    url.protocol + "//" + (req.headers.get("host") ?? url.host);
  if (
    (site && site !== "same-origin" && site !== "none") ||
    (origin && origin !== expected)
  )
    throw new ApiError(
      403,
      "This request must originate from the application.",
    );
}

export async function readJson(req: Request, limit: number) {
  if (
    !req.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    throw new ApiError(415, "Send a JSON request.");
  if (Number(req.headers.get("content-length")) > limit)
    throw new ApiError(413, "This submission exceeds the upload limit.");
  if (!req.body) throw new ApiError(400, "Check your submission.");
  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0,
    text = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > limit) {
        void reader.cancel().catch(() => {});
        throw new ApiError(413, "This submission exceeds the upload limit.");
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "Check your submission.");
  } finally {
    reader.releaseLock();
  }
}
