"use client";
import { useState, useEffect } from "react";
import {
  Target,
  ChevronDown,
  ArrowRight,
  Check,
  BookOpen,
  Info,
} from "lucide-react";
import { skills } from "../../lib/taxonomy";
import { level } from "../../lib/bkt";
import { read, save } from "../../lib/device";
import type { Task, Attempt } from "../../lib/practice";
import { MathLine, useApi } from "../shared";
import Editor from "./Editor";
const pct = (v: number) => Math.round(v * 100) + "%";
const delta = (v: number) =>
  (v >= 0 ? "+" : "−") + Math.abs(100 * v).toFixed(1) + "%";
type Session = { attempts: number; completed: number; gain: number };
const empty: Session = { attempts: 0, completed: 0, gain: 0 };
function stored() {
  return skills.map((_, i) => {
    const p = Number(read("mastery" + i) ?? 0.2);
    return p >= 0 && p <= 1 ? p : 0.2;
  });
}
const tiers = ["scaffolded", "standard", "challenge", "mastered"];
export default function Practice() {
  const { run, busy, notice, demo } = useApi();
  const [values, master] = useState(skills.map(() => 0.2)),
    [skill, set] = useState(0),
    [task, ask] = useState<Task>(),
    [result, show] = useState<Attempt>(),
    [misses, miss] = useState(0),
    [change, diff] = useState(0),
    [expanded, expand] = useState(false),
    [example, reveal] = useState(false),
    [session, track] = useState(empty),
    [summary, finish] = useState(false),
    [history, archive] = useState<Session[]>([]),
    [volatile, temporary] = useState(false);
  const p = values[skill],
    queue = skills.map((_, i) => i).sort((a, b) => values[a] - values[b]),
    stage = level(p);
  function next(s: number, all = values) {
    const start = all[s];
    if (summary) {
      track(empty);
      finish(false);
    }
    set(s);
    expand(false);
    reveal(false);
    show(undefined);
    miss(0);
    ask(undefined);
    run(
      "practice/generate",
      {
        skill: s,
        p: start,
        ...(s === skill && task ? { previous: task.latex } : {}),
      },
      (r: Omit<Task, "start">) => ask({ ...r, start }),
    );
  }
  useEffect(() => {
    const all = stored();
    master(all);
    const i = Number(new URLSearchParams(location.search).get("skill"));
    next(Number.isInteger(i) && skills[i] ? i : 0, all);
    try {
      const h = JSON.parse(read("practiceSessions") || "[]");
      if (Array.isArray(h))
        archive(
          h.filter(
            (x) =>
              x &&
              Number.isFinite(x.gain) &&
              x.attempts > 0 &&
              Number.isInteger(x.completed),
          ),
        );
    } catch {}
  }, []);
  function submit(answer: string, steps: string[]) {
    if (!task) return;
    run(
      "practice/submit",
      { skill, p, n: task.n, start: task.start, answer, steps, misses },
      (r: Attempt) => {
        master(values.map((v, i) => (i === skill ? r.p : v)));
        diff(r.p - p);
        show(r);
        reveal(false);
        if (!save("mastery" + skill, String(r.p))) temporary(true);
        if (!r.ok) miss(misses + 1);
        const updated = {
          attempts: session.attempts + 1,
          completed: session.completed + Number(r.ok),
          gain: session.gain + r.p - p,
        };
        track(updated);
        if (updated.completed >= 5 || (p < 0.85 && r.p >= 0.85)) {
          finish(true);
          const recent = [updated, ...history].slice(0, 20);
          archive(recent);
          if (!save("practiceSessions", JSON.stringify(recent)))
            temporary(true);
        }
      },
    );
  }
  return (
    <>
      <div className="row mb-7">
        <div>
          <h1>Adaptive practice</h1>
          <p>One skill at a time. Your progress stays on this device.</p>
        </div>
        <div
          className="dots"
          aria-label={session.completed + " problems completed"}
        >
          {[1, 2, 3, 4, 5].map((i) => (
            <span key={i} className={session.completed >= i ? "done" : ""}>
              {session.completed >= i ? <Check size={15} /> : i}
            </span>
          ))}
        </div>
      </div>
      <div className="practice">
        <aside className="card queue">
          <button
            className="row drawer"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            Skill queue · {skills.length}
            <ChevronDown />
          </button>
          <div className={expanded ? "list open" : "list"}>
            <h2>Skill queue</h2>
            <p>Lowest mastery first</p>
            <button
              disabled={busy}
              className="target"
              onClick={() => next(queue[0])}
            >
              <Target />
              Auto-target weakest skill
            </button>
            <div className="skills">
              {queue.map((i) => (
                <button
                  key={i}
                  disabled={busy}
                  aria-pressed={skill === i}
                  onClick={() => {
                    if (i !== skill) next(i);
                    else expand(false);
                  }}
                >
                  <span>{skills[i][0]}</span>
                  <b>{pct(values[i])}</b>
                </button>
              ))}
            </div>
          </div>
        </aside>
        <div className="min-w-0">
          <section className="card mastery">
            <div className="row">
              <div>
                <small>Focus skill</small>
                <h2>{skills[skill][0]}</h2>
              </div>
              <strong>{pct(p)}</strong>
            </div>
            <div
              className="meter"
              role="progressbar"
              aria-label="Mastery"
              aria-valuenow={Math.round(p * 100)}
            >
              <div style={{ width: pct(p) }} />
            </div>
            <div className="levels">
              {tiers.map((t) => (
                <span key={t} className={stage === t ? "current" : ""}>
                  {t}
                </span>
              ))}
              <button className="info" aria-label="How mastery changes">
                <Info />
                <span role="tooltip">
                  Each attempt updates your estimated mastery. Standard starts
                  at 45%, challenge at 80% and mastery at 85%. Changes apply to
                  the next problem.
                </span>
              </button>
            </div>
            {result && (
              <b className={"delta " + (change >= 0 ? "up" : "down")}>
                {delta(change)}{" "}
                {change >= 0 ? "mastery" : "· Let’s reinforce this"}
              </b>
            )}
          </section>
          {notice}
          {volatile && (
            <p>
              Device storage unavailable. Progress will last for this visit.
            </p>
          )}
          {summary ? (
            <section className="card mt-5">
              <small>Session summary</small>
              <h2>
                {stage === "mastered"
                  ? "Skill mastered!"
                  : "Five problems complete!"}
              </h2>
              <p className="my-5">
                {session.completed} correct in {session.attempts} attempts ·{" "}
                {pct(session.completed / session.attempts)} accuracy ·{" "}
                {delta(session.gain)} total mastery
              </p>
              <div className="actions">
                <button
                  className="primary"
                  onClick={() => next(queue.find((x) => x !== skill)!)}
                >
                  Next weak skill <ArrowRight />
                </button>
                <a href="/">Return to scanner</a>
              </div>
            </section>
          ) : (
            task && (
              <section className="card mt-5 problem">
                <div className="row">
                  <h2>
                    {task.latex.includes("square")
                      ? "Fill in the box"
                      : "Evaluate the expression"}
                  </h2>
                  <small className="pill">{task.tier}</small>
                </div>
                <div className="equation">
                  <MathLine s={task.latex} />
                </div>
                {result && (
                  <div
                    role="status"
                    className={result.ok ? "good feedback" : "bad feedback"}
                  >
                    {result.index >= 0 && (
                      <b>Revisit step {result.index + 1}. </b>
                    )}
                    {result.feedback}
                  </div>
                )}
                {result?.ok ? (
                  <button className="primary" onClick={() => next(skill)}>
                    Next problem <ArrowRight />
                  </button>
                ) : (
                  <>
                    <Editor
                      key={task.n}
                      busy={busy}
                      index={result?.index ?? -1}
                      submit={submit}
                      demo={demo}
                    />
                    {result?.example && (
                      <>
                        <button
                          className="mt-5 similar"
                          onClick={() => reveal(!example)}
                        >
                          <BookOpen />
                          {example
                            ? "Hide example"
                            : "See a similar worked example"}
                        </button>
                        {example && (
                          <div className="worked">
                            <b>Different problem</b>
                            <MathLine s={result.example.prompt} />
                            {result.example.steps.map((s, i) => (
                              <div key={i}>
                                <small>Step {i + 1}</small>
                                <MathLine s={s} />
                              </div>
                            ))}
                            <p>{result.example.trap}</p>
                            <button
                              onClick={() => {
                                reveal(false);
                                document
                                  .querySelector<HTMLInputElement>(
                                    '[aria-label="Your answer"]',
                                  )
                                  ?.select();
                              }}
                            >
                              Retry original problem
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </section>
            )
          )}
          {history.length > 0 && (
            <details className="mt-5">
              <summary>Recent sessions</summary>
              {history.map((s, i) => (
                <p key={i}>
                  {s.completed} correct · {pct(s.completed / s.attempts)}{" "}
                  accuracy · {delta(s.gain)} mastery
                </p>
              ))}
            </details>
          )}
        </div>
      </div>
    </>
  );
}
