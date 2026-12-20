import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import {
  joinClassroom,
  readJson,
  requireMember,
  sameOrigin,
  sessionCookie,
  workProof,
} from "../lib/access";
import { classify } from "../lib/classifier";
import { responses } from "../lib/responses";

test("S-01 classroom membership is scoped by room and teacher role", () => {
  const credential = randomBytes(32).toString("base64url");
  process.env.CLASSROOM_SESSION_SECRET = randomBytes(32).toString("base64url");
  process.env.CLASSROOM_MEMBERS_JSON = JSON.stringify([
    {
      room: "QA-MEMBER",
      member: "learner",
      role: "student",
      digest: createHash("sha256").update(credential).digest("hex"),
    },
  ]);
  try {
    const url = "https://school.example/api/classroom/join";
    const cookie = sessionCookie(
      new Request(url),
      joinClassroom("QA-MEMBER", credential),
    );
    assert.match(cookie, /HttpOnly; SameSite=Strict/);
    assert.match(cookie, /Secure/);
    const request = new Request(url, {
      headers: { cookie: cookie.split(";")[0] },
    });
    const member = requireMember(request, "QA-MEMBER");
    assert.equal(member.role, "student");
    assert.throws(() => requireMember(request, "QA-MEMBER", true), {
      status: 403,
    });
    assert.throws(() => requireMember(request, "OTHER-ROOM"), { status: 403 });
    assert.throws(() => requireMember(new Request(url), "QA-MEMBER"), {
      status: 401,
    });
    assert.notEqual(
      workProof(member, ["4+5", "10"]),
      workProof(member, ["5+5", "11"]),
    );
    process.env.CLASSROOM_MEMBERS_JSON = "[]";
    assert.throws(() => requireMember(request, "QA-MEMBER"), { status: 401 });
  } finally {
    delete process.env.CLASSROOM_MEMBERS_JSON;
    delete process.env.CLASSROOM_SESSION_SECRET;
  }
});

test("S-02 the streaming JSON size check runs before decoding the body", async () => {
  const req = new Request("http://localhost/api/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: "A".repeat(128) }),
  });
  await assert.rejects(readJson(req, 64), { status: 413 });
});

test("S-01 origin check accepts the browser authority on the same app", () => {
  const req = new Request("http://localhost:3281/api/practice/generate", {
    headers:{origin:"http://127.0.0.1:3281",host:"127.0.0.1:3281","sec-fetch-site":"same-origin"},
  });
  assert.doesNotThrow(()=>sameOrigin(req));
});

test("AI-01 applies the operation instead of treating all fractions as addition", () => {
  const a = classify("5/11*7/13", "35/24");
  const b = classify("5/11+7/13", "12/24");
  assert.equal(a.skill, 11);
  assert.equal(b.skill, 1);
  assert.equal(a.match.uncertain, false);
  assert.equal(classify("23(x+11)=187", "7x-13=5").match.uncertain, true);
});

test("R-02 protocol validation rejects successful bodies with missing exercise data", () => {
  assert.equal(
    responses["practice/generate"].safeParse({ n: 4, tier: "standard" })
      .success,
    false,
  );
  assert.equal(
    responses["practice/generate"].safeParse({
      n: 4,
      tier: "standard",
      latex: "1+2",
    }).success,
    true,
  );
  assert.equal(
    responses["teacher/analytics"].safeParse({ rank: [{ skill: 32 }] }).success,
    false,
  );
});
