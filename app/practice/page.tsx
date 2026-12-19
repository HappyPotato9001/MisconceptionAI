"use client";
import { useEffect, useState } from "react";
import { skills } from "../../lib/taxonomy";
import { MathLine, useApi } from "../shared";
export default function Practice() {
  const { run, busy, notice } = useApi(),
    [skill, set] = useState(0),
    [p, master] = useState(0.2),
    [task, ask] = useState<any>(),
    [answer, type] = useState(""),
    [result, show] = useState<any>();
  function next(s: number) {
    const start = Number(localStorage["mastery" + s] || 0.2);
    set(s);
    master(start);
    type("");
    show(null);
    ask(null);
    run("practice/generate", { skill: s, p: start }, (r) =>
      ask({ ...r, start }),
    );
  }
  useEffect(() => {
    const i = Number(new URLSearchParams(location.search).get("skill"));
    next(Number.isInteger(i) && skills[i] ? i : 0);
  }, []);
  return (
    <>
      <h1>Adaptive practice</h1>
      <p>
        Work at your own pace. Each attempt updates your mastery on this device.
      </p>
      <div className="split mt-8">
        <section className="card">
          <h2>Focus skill</h2>
          <select
            className="my-6"
            value={skill}
            disabled={busy}
            onChange={(e) => next(+e.target.value)}
          >
            {skills.map(([s], i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
          <b>Mastery · {Math.round(100 * p)}%</b>
          <progress value={p} max={1} />
        </section>
        <section className="card">
          {task && (
            <>
              <b className="capitalize text-blue-600">{task.tier}</b>
              <h2>
                {task.latex.includes("square")
                  ? "Fill in the box"
                  : "Evaluate the expression"}
              </h2>
              <div className="text-center my-10 text-2xl">
                <MathLine s={task.latex} />
              </div>
              {result?.ok ? (
                <button className="primary" onClick={() => next(skill)}>
                  Next problem →
                </button>
              ) : (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      "practice/submit",
                      {
                        skill,
                        p,
                        n: task.n,
                        start: task.start,
                        answer: Number(answer),
                      },
                      (r) => {
                        master(r.p);
                        localStorage["mastery" + skill] = r.p;
                        show(r);
                        type("");
                      },
                    );
                  }}
                >
                  <input
                    type="number"
                    required
                    step="any"
                    value={answer}
                    onChange={(e) => type(e.target.value)}
                    placeholder="Your number"
                  />
                  <button disabled={busy} className="primary">
                    Check
                  </button>
                </form>
              )}
              <p className="mt-5">{result?.feedback}</p>
            </>
          )}
          {notice}
        </section>
      </div>
    </>
  );
}
