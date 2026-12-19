"use client";
import { useState } from "react";
import { ArrowRight, RotateCcw, Eye } from "lucide-react";
import type { reviewDeck } from "../../lib/evaluation";
import { skills } from "../../lib/taxonomy";
import { MathLine } from "../MathRenderer";
import { useLanguage } from "../locale";
type Choice = { step: number; skill: number };
export default function Review({
  cases,
}: {
  cases: Awaited<ReturnType<typeof reviewDeck>>;
}) {
  const { l, tr } = useLanguage();
  const [answers, save] = useState<Choice[]>([]);
  const [step, choose] = useState<number>();
  const [skill, label] = useState("");
  const [shown, reveal] = useState(false);
  const i = answers.length - Number(shown);
  const row = cases[i];
  const category = (s: number) =>
    s === -2
      ? l("Need more context", "Falta contexto")
      : s < 0
        ? l("No error", "Sin error")
        : tr(skills[s][0]);
  const location = (n: number) =>
    n < 0 ? category(-1) : l("Line ", "Línea ") + (n + 1);
  const suggestion = (s: number) =>
    s === -1
      ? l(
          "How would you justify the last change?",
          "¿Cómo justificarías el último cambio?",
        )
      : tr(skills[s === -2 ? 16 : s][1]);
  function advance(reset = false) {
    if (reset) save([]);
    choose(undefined);
    label("");
    reveal(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const intro = (
    <small className="eyebrow">
      {l(
        "Teacher lab · Synthetic work",
        "Laboratorio docente · Ejemplos sintéticos",
      )}
    </small>
  );
  if (!row)
    return (
      <section className="blind">
        {intro}
        <h1>{l("Your review", "Tu revisión")}</h1>
        <p>
          {l(
            "Compare your decisions with the authored reference. A disagreement can be worth discussing. The work alone cannot tell us what a student was thinking.",
            "Compara tus decisiones con la referencia. Vale la pena discutir las diferencias. El trabajo por sí solo no revela lo que pensaba el estudiante.",
          )}
        </p>
        <div className="reviewTotals">
          {[
            l("First steps agreed", "Coincidencias de paso"),
            l("Full decisions agreed", "Coincidencias completas"),
            l("Model deferrals", "Abstenciones del modelo"),
          ].map((title, k) => (
            <div key={title} className="card">
              <strong>
                {
                  answers.filter((a, n) =>
                    k === 2
                      ? cases[n].deferred
                      : a.step === cases[n].index &&
                        (k === 0 || a.skill === cases[n].expected),
                  ).length
                }{" "}
                / {cases.length}
              </strong>
              {title}
            </div>
          ))}
        </div>
        {cases.map((r, n) => (
          <details className="card my-3" key={r.caseId}>
            <summary>
              #{r.caseId} · {location(answers[n].step)} ·{" "}
              {category(answers[n].skill)}
            </summary>
            <p>
              {l("Reference", "Referencia")} · {location(r.index)} ·{" "}
              {category(r.expected)}
            </p>
            <p>
              {l("Model", "Modelo")} · {location(r.found)} ·{" "}
              {category(r.deferred ? -2 : r.predicted)}
            </p>
          </details>
        ))}
        <p>
          {l(
            "These six selected development cases include two deferrals and one valid control. This is a rehearsal for human review. It measures neither student progress nor independent model accuracy.",
            "Estos seis casos seleccionados incluyen dos abstenciones y un control válido. Es un ensayo de revisión humana. No mide el progreso ni la precisión independiente del modelo.",
          )}
        </p>
        <div className="actions mt-5">
          <button onClick={() => advance(true)}>
            <RotateCcw />
            {l("Start again", "Reiniciar")}
          </button>
          <a href="/impact#evidence">
            {l("See all 30 tests", "Ver las 30 pruebas")}
          </a>
        </div>
      </section>
    );
  const model = row.deferred ? -2 : row.predicted;
  const options = [0, 1, 2, 3, 4, 16, -2];
  return (
    <section className="blind">
      {intro}
      <h1>
        {l("Would you ask the same question?", "¿Harías la misma pregunta?")}
      </h1>
      <p>
        {l(
          "Pick the first incorrect line and a possible cause. See the model’s decision only after you commit to yours.",
          "Elige la primera línea incorrecta y una posible causa. Verás la decisión del modelo después de confirmar la tuya.",
        )}
      </p>
      <div className="reviewTrack" aria-hidden="true">
        {cases.map((r, n) => (
          <span
            key={r.caseId}
            className={
              n < i || (n === i && shown) ? "done" : n === i ? "now" : ""
            }
          />
        ))}
      </div>
      <b aria-live="polite">
        {l("Review", "Revisión")} {i + 1} / {cases.length}
      </b>
      <div className="blindPanel">
        <div className="card blindWork">
          <h2>{l("Where would you pause?", "¿Dónde te detendrías?")}</h2>
          {[...row.work, ""].map((s, n) => {
            const id = s ? n : -1;
            return (
              <button
                key={n}
                disabled={shown}
                aria-pressed={step === id}
                onClick={() => {
                  choose(id);
                  if (id < 0) label("");
                }}
              >
                {s ? (
                  <>
                    <b>{n + 1}</b>
                    <MathLine s={s.replaceAll("*", "\\times ")} />
                  </>
                ) : (
                  category(-1)
                )}
              </button>
            );
          })}
        </div>
        <div className="card blindDecision" aria-live="polite">
          {shown ? (
            <>
              <small className="eyebrow">
                {l("Decision revealed", "Decisión revelada")} · #{row.caseId}
              </small>
              {[
                [l("You", "Tú"), step!, answers[i].skill],
                [l("Model", "Modelo"), row.found, model],
                [l("Reference", "Referencia"), row.index, row.expected],
              ].map(([name, n, s]) => (
                <p key={name}>
                  <b>{name}</b> · {location(+n)}
                  {+n >= 0 ? " · " + category(+s) : ""}
                </p>
              ))}
              <div className="promptBox">
                <b>{l("Your question", "Tu pregunta")}</b>
                <p>{suggestion(answers[i].skill)}</p>
                {answers[i].skill !== model && (
                  <>
                    <b>{l("Model prompt", "Pregunta del modelo")}</b>
                    <p>{suggestion(model)}</p>
                  </>
                )}
              </div>
              <button className="primary" onClick={() => advance()}>
                {i === cases.length - 1
                  ? l("View summary", "Ver resumen")
                  : l("Next case", "Siguiente caso")}
                <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <h2>
                <label htmlFor="cause">
                  {l("What might explain it?", "¿Qué podría explicarlo?")}
                </label>
              </h2>
              {step === -1 ? (
                <p>
                  {l(
                    "You would let this student continue.",
                    "Dejarías que este estudiante siguiera.",
                  )}
                </p>
              ) : (
                <select
                  className="blindChoice"
                  id="cause"
                  value={skill}
                  onChange={(e) => label(e.target.value)}
                >
                  <option value="">
                    {l("Choose a possible cause", "Elige una posible causa")}
                  </option>
                  {options.map((k) => (
                    <option key={k} value={k}>
                      {category(k)}
                    </option>
                  ))}
                </select>
              )}
              {(skill || step === -1) && (
                <div className="promptBox">
                  {suggestion(step === -1 ? -1 : Number(skill))}
                </div>
              )}
              <button
                className="primary blindReveal"
                disabled={step === undefined || (step !== -1 && !skill)}
                onClick={() => {
                  if (step === undefined) return;
                  save([
                    ...answers,
                    { step, skill: step === -1 ? -1 : Number(skill) },
                  ]);
                  reveal(true);
                }}
              >
                <Eye />
                {l("Compare decisions", "Comparar decisiones")}
              </button>
            </>
          )}
        </div>
      </div>
      <p>
        {l(
          "Your choices stay in this tab until you leave or refresh. They never change class reports.",
          "Tus decisiones se borran al salir o actualizar. No cambian los informes de clase.",
        )}
      </p>
    </section>
  );
}
