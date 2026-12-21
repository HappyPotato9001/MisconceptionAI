"use client";
import { localMath, useLanguage } from "../locale";
import { useState, useEffect } from "react";
import {
  Shuffle,
  Target,
  ChevronDown,
  ArrowRight,
  Check,
  BookOpen,
  Info,
} from "lucide-react";
import { practiceSkills as skills, topics } from "../../lib/catalog";
import { level } from "../../lib/bkt";
import {
  progressKey,
  read,
  readDraft,
  save,
  saveDraft,
} from "../../lib/device";
import { responses } from "../../lib/responses";
import { z } from "zod";
import type { Task, Attempt } from "../../lib/practice";
import { MathLine, useApi, isJudge } from "../shared";
import { Tour, Bkt } from "../Tour";
import Editor from "./Editor";
const pct = (v: number) => Math.round(v * 100) + "%";
const delta = (v: number) =>
  (v >= 0 ? "+" : "−") + Math.abs(100 * v).toFixed(1) + "%";
type Session = { attempts: number; completed: number; gain: number };
const empty: Session = { attempts: 0, completed: 0, gain: 0 };
function stored(scope: string) {
  return skills.map((_, i) => {
    const p = Number(read(progressKey(scope, "mastery" + i)) ?? 0.2);
    return p >= 0 && p <= 1 ? p : 0.2;
  });
}
const tiers = ["scaffolded", "standard", "challenge", "mastered"];
const savedTask = z.object({
  skill: z
    .int()
    .min(0)
    .max(skills.length - 1),
  task: responses["practice/generate"].extend({
    start: z.number().min(0).max(1),
  }),
  misses: z.int().min(0).max(100),
});
const skillId = z
  .int()
  .min(0)
  .max(skills.length - 1);
function selectedSkill(value: string | null) {
  if (value === null || !/^\d+$/.test(value)) return undefined;
  const parsed = skillId.safeParse(Number(value));
  return parsed.success ? parsed.data : undefined;
}
export default function Practice() {
  const { es, l, tr } = useLanguage();
  const tierName = (name: string) =>
    es
      ? ["Con apoyo", "Estándar", "Reto", "Dominado"][tiers.indexOf(name)]
      : name;
  const { run, busy, notice, demo, judge, ready, scope } = useApi();
  const [topic, filter] = useState(-1);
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
    [volatile, temporary] = useState(false),
    [choosing, choose] = useState(false);
  const taskKey = (id: number) => progressKey(scope, "practice-task/" + id);
  const draftKey = (id: number) => progressKey(scope, "practice-input/" + id);
  const currentKey = progressKey(scope, "practice-current");
  const p = values[skill],
    queue = skills.map((_, i) => i).sort((a, b) => values[a] - values[b]),
    stage = level(p);
  const visible = queue.filter(
    (i) => !topics[topic] || topics[topic].ids.includes(i),
  );
  function mix() {
    const options = visible.filter((i) => choosing || i !== skill);
    next(options[Math.floor(Math.random() * options.length)]);
  }
  const directions: Record<number, string> = {
    32: l("Convert meters to centimeters", "Convierte metros a centímetros"),
    33: l("Express the duration in minutes", "Expresa la duración en minutos"),
    34: l("Find the change in dollars", "Calcula el cambio en dólares"),
    35: l(
      "Find the price of one item in dollars",
      "Calcula el precio de un artículo en dólares",
    ),
    36: l(
      "Find the x-coordinate of the midpoint",
      "Halla la coordenada x del punto medio",
    ),
    37: l(
      "Reflect P across the x-axis. What is the new y-coordinate?",
      "Refleja P sobre el eje x. ¿Cuál es la nueva coordenada y?",
    ),
    38: l(
      "Evaluate the function at the given input",
      "Evalúa la función en el valor indicado",
    ),
    39: l("Evaluate the composition", "Evalúa la composición"),
    40: l("Find the larger root", "Halla la raíz mayor"),
    41: l(
      "Find the x-coordinate of the vertex",
      "Halla la coordenada x del vértice",
    ),
    42: l(
      "Use the opposite side and hypotenuse. Enter the sine as a fraction.",
      "Usa el cateto opuesto y la hipotenusa. Escribe el seno como fracción.",
    ),
    43: l(
      "Use the opposite and adjacent sides. Enter the tangent as a fraction.",
      "Usa los catetos opuesto y adyacente. Escribe la tangente como fracción.",
    ),
    44: l(
      "Find the population after the given number of periods",
      "Halla la población tras los períodos indicados",
    ),
    45: l("Evaluate the logarithm", "Calcula el logaritmo"),
    46: l(
      "Find the derivative at the given input",
      "Calcula la derivada en el punto indicado",
    ),
    47: l("Evaluate the definite integral", "Calcula la integral definida"),
    18: l("Find the remainder", "Halla el residuo"),
    22: l("Find the discounted price", "Calcula el precio final"),
    24: l(
      "Find the slope between the points",
      "Calcula la pendiente entre los puntos",
    ),
    25: l(
      "Continue the arithmetic sequence",
      "Continúa la sucesión aritmética",
    ),
    26: l(
      "Find the missing angle in degrees",
      "Calcula el ángulo que falta en grados",
    ),
    27: l(
      "Find the area using base and height",
      "Calcula el área con la base y la altura",
    ),
    28: l(
      "Find the volume of the rectangular box",
      "Calcula el volumen de la caja rectangular",
    ),
    31: l(
      "Pick an integer uniformly from this set. Find the probability as a fraction.",
      "Elige un entero del conjunto al azar, todos con igual probabilidad. Escribe la probabilidad como fracción.",
    ),
  };
  function openSkill(s: number, all: number[], resume = true) {
    const start = all[s];
    const walkthrough = isJudge();
    choose(false);
    if (!walkthrough) saveDraft(currentKey, s);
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
    const saved =
      !walkthrough && resume && savedTask.safeParse(readDraft(taskKey(s)));
    if (saved && saved.success && saved.data.skill === s) {
      ask(saved.data.task);
      miss(saved.data.misses);
      return;
    }
    run(
      "practice/generate",
      {
        skill: s,
        p: start,
        ...(s === skill && task ? { previous: task.latex } : {}),
      },
      (r: Omit<Task, "start">) => {
        const nextTask = { ...r, start };
        ask(nextTask);
        if (!walkthrough) {
          saveDraft(taskKey(s), { skill: s, task: nextTask, misses: 0 });
          saveDraft(draftKey(s), null);
        }
      },
    );
  }
  function next(s: number, resume = true) {
    const url = new URL(location.href);
    if (!isJudge() || choosing) {
      url.searchParams.delete("choose");
      url.searchParams.set("skill", String(s));
      window.history.replaceState(null, "", url);
    }
    openSkill(s, values, resume);
  }
  useEffect(() => {
    if (!ready) return;
    const all = isJudge() ? skills.map(() => 0.2) : stored(scope);
    master(all);
    const params = new URLSearchParams(location.search);
    const selected = selectedSkill(params.get("skill"));
    const walkthrough = isJudge();
    if (!walkthrough) {
      const oldTaskKey = progressKey(scope, "practice-task");
      const oldInputKey = progressKey(scope, "practice-input");
      const legacy = savedTask.safeParse(readDraft(oldTaskKey));
      if (legacy.success) {
        const id = legacy.data.skill;
        const migrated =
          readDraft(taskKey(id)) !== null ||
          (saveDraft(draftKey(id), readDraft(oldInputKey)) &&
            saveDraft(taskKey(id), legacy.data));
        if (migrated) {
          if (readDraft(currentKey) === null) saveDraft(currentKey, id);
          saveDraft(oldTaskKey, null);
          saveDraft(oldInputKey, null);
        }
      }
    }
    const last = skillId.safeParse(walkthrough ? null : readDraft(currentKey));
    const initial = selected ?? (last.success ? last.data : 0);
    const prior = Number(params.get("prior") ?? 0.2);
    if (walkthrough && prior >= 0 && prior <= 1) all[initial] = prior;
    if (params.get("choose") === "1") choose(true);
    else openSkill(initial, all);
    try {
      if (isJudge()) return;
      const ongoing = JSON.parse(
        read(progressKey(scope, "activeSession")) || "null",
      );
      if (
        ongoing &&
        Number.isInteger(ongoing.completed) &&
        ongoing.completed >= 0 &&
        ongoing.completed < 5 &&
        Number.isInteger(ongoing.attempts) &&
        ongoing.attempts >= ongoing.completed &&
        Number.isFinite(ongoing.gain)
      )
        track(ongoing);
      const h = JSON.parse(
        read(progressKey(scope, "practiceSessions")) || "[]",
      );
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
  }, [ready, scope]);
  function submit(answer: string, steps: string[]) {
    if (!task || busy) return;
    run(
      "practice/submit",
      { skill, p, n: task.n, start: task.start, answer, steps, misses },
      (r: Attempt) => {
        master(values.map((v, i) => (i === skill ? r.p : v)));
        diff(r.p - p);
        show(r);
        reveal(false);
        if (!judge && !save(progressKey(scope, "mastery" + skill), String(r.p)))
          temporary(true);
        if (!r.ok) miss(misses + 1);
        const updated = {
          attempts: session.attempts + 1,
          completed: session.completed + Number(r.ok),
          gain: session.gain + r.p - p,
        };
        track(updated);
        if (!judge) {
          save(progressKey(scope, "activeSession"), JSON.stringify(updated));
          if (r.ok) {
            saveDraft(taskKey(skill), null);
            saveDraft(draftKey(skill), null);
          } else
            saveDraft(taskKey(skill), {
              skill,
              task,
              misses: Math.min(100, misses + 1),
            });
        }
        if (updated.completed >= 5 || (p < 0.85 && r.p >= 0.85)) {
          finish(true);
          const recent = [updated, ...history].slice(0, 20);
          archive(recent);
          if (!judge) save(progressKey(scope, "activeSession"), "null");
          if (
            !judge &&
            !save(
              progressKey(scope, "practiceSessions"),
              JSON.stringify(recent),
            )
          )
            temporary(true);
        }
      },
    );
  }
  return (
    <>
      {judge && (
        <Tour step={3} done={!!result?.ok}>
          {result?.ok ? (
            <a className="primary" href="/teacher?judge=1">
              {l("Class report", "Informe de clase")} <ArrowRight />
            </a>
          ) : (
            <a href="#answer">{l("Go to problem", "Ir al ejercicio")}</a>
          )}
        </Tour>
      )}
      <div className="row mb-7">
        <div>
          <h1>{l("Adaptive practice", "Práctica adaptativa")}</h1>
          <p>
            {l(
              "One skill at a time. Your progress stays on this device.",
              "Practica a tu ritmo. Tu progreso se guarda en este dispositivo.",
            )}
          </p>
        </div>
        <div
          className="dots"
          aria-label={
            session.completed +
            l(" problems completed", " ejercicios completos")
          }
        >
          {[1, 2, 3, 4, 5].map((i) => (
            <span key={i} className={session.completed >= i ? "done" : ""}>
              {session.completed >= i ? <Check size={15} /> : i}
            </span>
          ))}
        </div>
      </div>
      {choosing && (
        <p className="mb-4" role="status">
          {l(
            "The cause of the error was uncertain. Choose a skill to practice or revisit the operation you intended.",
            "La causa del error no está clara. Elige una habilidad para practicar o revisa la operación que querías hacer.",
          )}
        </p>
      )}
      {(!judge || choosing) && (
        <section
          className="topicbar"
          aria-label={l("Practice topics", "Temas de práctica")}
        >
          <label>
            {l("Topic", "Tema")}
            <select
              disabled={busy}
              value={topic}
              onChange={(e) => {
                const id = Number(e.target.value);
                filter(id);
                if (id >= 0) next(topics[id].ids[0]);
              }}
            >
              <option value={-1}>
                {l("All topics", "Todos los temas")} · {skills.length}
              </option>
              {topics.map((group, i) => (
                <option key={i} value={i}>
                  {es ? group.es : group.name} · {group.ids.length}
                </option>
              ))}
            </select>
          </label>
          <label>
            {l("Choose a skill", "Elige una habilidad")}
            <select
              disabled={busy}
              value={choosing ? "" : skill}
              onChange={(e) => next(Number(e.target.value))}
            >
              {choosing && (
                <option value="" disabled>
                  {l("Select a skill", "Selecciona una habilidad")}
                </option>
              )}
              {(topics[topic]?.ids ?? topics.flatMap((g) => g.ids)).map((i) => (
                <option key={i} value={i}>
                  {tr(skills[i][0])}
                </option>
              ))}
            </select>
          </label>
          <button className="primary" disabled={busy || choosing} onClick={mix}>
            <Shuffle />
            {l("Mix it up", "Cambiar ejercicio")}
          </button>
        </section>
      )}
      <div
        className="practice"
        hidden={choosing}
        style={choosing ? { display: "none" } : undefined}
      >
        <aside className="card queue">
          <button
            className="row drawer"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            {l("Skill queue \u00b7", "Habilidades ·")} {visible.length}
            <ChevronDown />
          </button>
          <div className={expanded ? "list open" : "list"}>
            <h2>{l("Skill queue", "Habilidades")}</h2>
            <p>
              {l(
                "Lowest mastery first",
                "Primero las que necesitan más práctica",
              )}
            </p>
            <button
              disabled={busy}
              className="target"
              onClick={() => next(visible[0])}
            >
              <Target />
              {l("Auto-target weakest skill", "Practicar el punto más débil")}
            </button>
            <div className="skills">
              {visible.map((i) => (
                <button
                  key={i}
                  disabled={busy}
                  aria-pressed={skill === i}
                  onClick={() => {
                    if (i !== skill) next(i);
                    else expand(false);
                  }}
                >
                  <span>{tr(skills[i][0])}</span>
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
                <small>{l("Focus skill", "Habilidad actual")}</small>
                <h2>{tr(skills[skill][0])}</h2>
              </div>
              <strong>{pct(p)}</strong>
            </div>
            <div
              className="meter"
              role="progressbar"
              aria-label={l("Mastery", "Dominio")}
              aria-valuenow={Math.round(p * 100)}
            >
              <div style={{ width: pct(p) }} />
            </div>
            <div className="levels">
              {tiers.map((t) => (
                <span
                  key={tierName(t)}
                  className={stage === t ? "current" : ""}
                >
                  {tierName(t)}
                </span>
              ))}
              <button
                className="info"
                aria-label={l("How mastery changes", "Cómo cambia tu dominio")}
              >
                <Info />
                <span role="tooltip">
                  {l(
                    "Each attempt updates your estimated mastery. Standard starts at 45%, challenge at 80% and mastery at 85%. Changes apply to the next problem.",
                    "Cada intento actualiza tu nivel. Estándar desde el 45 %, reto desde el 80 % y dominio desde el 85 %. El cambio se aplica al próximo ejercicio.",
                  )}
                </span>
              </button>
            </div>
            {result && (
              <b className={"delta " + (change >= 0 ? "up" : "down")}>
                {delta(change)}{" "}
                {change >= 0
                  ? l("mastery", "de dominio")
                  : l("· Let’s reinforce this", "· Sigamos practicando")}
              </b>
            )}
          </section>
          {result && (
            <details className="card mt-5" open={judge && result.ok}>
              <summary>
                {l("How mastery changed", "Cómo cambió el dominio")}
              </summary>
              <Bkt prior={p - change} after={p} ok={result.ok} />
            </details>
          )}
          {notice}
          {volatile && (
            <p>
              {l(
                "Device storage unavailable. Progress will last for this visit.",
                "El progreso solo se guardará durante esta visita.",
              )}
            </p>
          )}
          {summary ? (
            <section className="card mt-5">
              <small>{l("Session summary", "Resumen de la sesión")}</small>
              <h2>
                {stage === "mastered"
                  ? l("Skill mastered!", "¡Habilidad dominada!")
                  : l(
                      "Five problems complete!",
                      "¡Completaste cinco ejercicios!",
                    )}
              </h2>
              <p className="my-5">
                {session.completed} {l("correct in", "aciertos en")}{" "}
                {session.attempts} {l("attempts", "intentos")} ·{" "}
                {pct(session.completed / session.attempts)}{" "}
                {l("accuracy", "de precisión")} · {delta(session.gain)}{" "}
                {l("total mastery", "de dominio total")}
              </p>
              <div className="actions">
                <button
                  className="primary"
                  onClick={() => next(visible.find((x) => x !== skill)!)}
                >
                  {l("Next weak skill", "Otra habilidad")} <ArrowRight />
                </button>
                <a href="/">{l("Return to scanner", "Volver al escáner")}</a>
              </div>
            </section>
          ) : (
            task && (
              <section id="answer" className="card mt-5 problem">
                <div className="row">
                  <h2>
                    {directions[skill] ??
                      (task.latex.includes("square")
                        ? l("Fill in the box", "Completa el recuadro")
                        : l("Evaluate the expression", "Calcula la expresión"))}
                  </h2>
                  <small className="pill">{tierName(task.tier)}</small>
                </div>
                <div className="equation">
                  <MathLine s={localMath(task.latex, es)} />
                </div>
                {result && (
                  <div
                    role="status"
                    className={result.ok ? "good feedback" : "bad feedback"}
                  >
                    {result.index >= 0 && (
                      <b>
                        {l("Revisit step", "Revisa el paso")} {result.index + 1}
                        .{" "}
                      </b>
                    )}
                    {result.ok
                      ? l(result.feedback, "¡Bien razonado! Prueba otro.")
                      : tr(result.feedback)}
                  </div>
                )}
                {judge && result?.ok && (
                  <a className="primary mb-4" href="/teacher?judge=1">
                    {l("View class insights", "Ver resumen de clase")}{" "}
                    <ArrowRight />
                  </a>
                )}
                {result?.ok ? (
                  <button
                    className="primary"
                    onClick={() => next(skill, false)}
                  >
                    {l("Next problem", "Otro ejercicio")} <ArrowRight />
                  </button>
                ) : (
                  <>
                    <Editor
                      key={scope + "/" + skill + "/" + task.n}
                      draftKey={judge ? undefined : draftKey(skill)}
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
                            ? l("Hide example", "Ocultar ejemplo")
                            : l(
                                "See a similar worked example",
                                "Ver otro ejemplo resuelto",
                              )}
                        </button>
                        {example && (
                          <div className="worked">
                            <b>{l("Different problem", "Otro problema")}</b>
                            <MathLine
                              s={localMath(result.example.prompt, es)}
                            />
                            {result.example.steps.map((s, i) => (
                              <div key={i}>
                                <small>
                                  {l("Step", "Paso")} {i + 1}
                                </small>
                                <MathLine s={localMath(s, es)} />
                              </div>
                            ))}
                            <p>
                              {es
                                ? skills[skill]
                                    .filter((_, i) => [0, 2, 3].includes(i))
                                    .map(tr)
                                    .join(" · ")
                                : result.example.trap}
                            </p>
                            <button
                              onClick={() => {
                                reveal(false);
                                document
                                  .querySelector<HTMLInputElement>(
                                    ".answer input",
                                  )
                                  ?.select();
                              }}
                            >
                              {l(
                                "Retry original problem",
                                "Reintentar el problema inicial",
                              )}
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
              <summary>{l("Recent sessions", "Sesiones recientes")}</summary>
              {history.map((s, i) => (
                <p key={i}>
                  {s.completed} {l("correct", "aciertos")} ·{" "}
                  {pct(s.completed / s.attempts)}{" "}
                  {l("accuracy", "de precisión")} · {delta(s.gain)}{" "}
                  {l("mastery", "de dominio")}
                </p>
              ))}
            </details>
          )}
        </div>
      </div>
    </>
  );
}
