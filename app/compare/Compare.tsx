"use client";
import { useState, useEffect } from "react";
import type { comparison } from "../../lib/comparison";
import { skills } from "../../lib/taxonomy";
import { MathLine } from "../shared";
import { useLanguage } from "../locale";
import { ArrowRight, Eye, RotateCcw } from "lucide-react";

export default function Compare({
  cases,
  matched,
}: Awaited<ReturnType<typeof comparison>>) {
  const { l, tr } = useLanguage();
  const [ready, enable] = useState(false);
  useEffect(() => enable(true), []);
  const [i, set] = useState(0),
    [phase, show] = useState(0),
    [choices, pick] = useState([-1, -1]);
  function reset(n: number) {
    set(n);
    show(0);
    pick([-1, -1]);
  }
  return (
    <div className="compare">
      <small className="eyebrow">
        {l("Reasoning lab · Synthetic pair", "Laboratorio · Par sintético")}{" "}
        {i + 1} / {cases.length}
      </small>
      <h1>
        {l(
          "Same wrong answer. Different mistakes.",
          "Misma respuesta incorrecta. Errores distintos.",
        )}
      </h1>
      <p aria-live="polite">
        {phase === 0
          ? l(
              "Can you tell who needs help with which concept?",
              "¿Puedes identificar qué concepto necesita repasar cada estudiante?",
            )
          : phase === 1
            ? l(
                "Choose the first incorrect line in each path, then compare with the model.",
                "Elige la primera línea incorrecta de cada camino y compara con el modelo.",
              )
            : l(
                "The checker stops at the first error. The classifier suggests a question for each student.",
                "La revisión se detiene en el primer error. El clasificador propone una pregunta para cada estudiante.",
              )}
      </p>
      <div className="paths">
        {cases[i].map(({ work, index, skill, question, correct }, j) => (
          <section className="card" key={j}>
            <h2>
              {l("Student", "Estudiante")} {"AB"[j]}
            </h2>
            {work.map((s, k) => {
              const label =
                phase === 2
                  ? k === index
                    ? l("First error", "Primer error")
                    : k > index
                      ? l("Skipped", "Sin revisar")
                      : l("Valid", "Válido")
                  : !k
                    ? l("Problem", "Problema")
                    : !phase
                      ? l("Incorrect", "Incorrecta")
                      : l("Line", "Línea") + " " + (k + 1);
              const content = (
                <>
                  <span>{label}</span>
                  <MathLine s={s.replaceAll("*", "\\times ")} />
                </>
              );
              return !phase && k === 1 ? (
                <div className="hiddenStep" key={k}>
                  {l("Intermediate step hidden", "Paso intermedio oculto")}
                </div>
              ) : phase === 1 && k ? (
                <button
                  key={k}
                  className="pathLine"
                  aria-pressed={choices[j] === k}
                  onClick={() => pick(choices.map((v, n) => (j === n ? k : v)))}
                >
                  {content}
                </button>
              ) : (
                <div
                  key={k}
                  className={
                    "pathLine " +
                    (phase === 2
                      ? k === index
                        ? "miss"
                        : k > index
                          ? "later"
                          : "valid"
                      : k === 2
                        ? "miss"
                        : "")
                  }
                >
                  {content}
                </div>
              );
            })}
            {phase === 2 && (
              <div className="pathFeedback">
                <strong>
                  {correct
                    ? tr(skills[skill][0])
                    : l("Needs review", "Requiere revisión")}
                </strong>
                {correct && question && <p>{tr(question)}</p>}
                {choices[j] > 0 && (
                  <small>
                    {choices[j] === index
                      ? l(
                          "You picked this step too.",
                          "Elegiste este mismo paso.",
                        )
                      : l("Your choice was line ", "Elegiste la línea ") +
                        (choices[j] + 1)}
                  </small>
                )}
              </div>
            )}
          </section>
        ))}
      </div>
      <div className="actions">
        {phase < 2 ? (
          <button
            className="primary"
            disabled={!ready}
            onClick={() => show(phase + 1)}
          >
            <Eye />
            {phase
              ? l("Reveal diagnoses", "Ver diagnósticos")
              : l("See the steps", "Ver los pasos")}
          </button>
        ) : (
          <button
            className="primary"
            onClick={() => reset((i + 1) % cases.length)}
          >
            {l("Next pair", "Siguiente par")}
            <ArrowRight />
          </button>
        )}
        {phase > 0 && (
          <button onClick={() => reset(i)}>
            <RotateCcw />
            {l("Replay", "Repetir")}
          </button>
        )}
        <a href="/?judge=1">{l("Try the scanner", "Probar el escáner")}</a>
      </div>
      <section className="card comparisonNotes">
        <h2>
          {l(
            "What do the middle steps add?",
            "¿Qué aportan los pasos intermedios?",
          )}
        </h2>
        <p>
          {l(
            "Each pair has an identical problem and wrong answer, but two different error locations and labels. A fixed rule using just those identical inputs must give the same diagnosis twice. It can match at most one per pair.",
            "Cada par comparte problema y respuesta incorrecta, pero cambia el paso y el tipo de error. Una regla fija con entradas idénticas dará el mismo diagnóstico dos veces. Puede acertar como máximo una vez por par.",
          )}
        </p>
        <p>
          <strong>
            {l("Answer-only ceiling", "Máximo con respuesta final")} ·{" "}
            {cases.length}/{cases.length * 2}
          </strong>
        </p>
        <p>
          <strong>
            {l("Step checker + classifier", "Verificador + clasificador")} ·{" "}
            {matched}/{cases.length * 2}
          </strong>
        </p>
        <p>
          {l(
            "Both the first error and its label must match. These are controlled examples from three templates, scored at build time with the demo model. They test whether the steps carry useful information. They do not measure handwriting accuracy or learning gains.",
            "Deben coincidir el primer error y su categoría. Son ejemplos controlados de tres plantillas evaluados con el modelo de demostración al compilar. Miden la información de los pasos, no la lectura de escritura ni el aprendizaje.",
          )}
        </p>
        <a href="/impact#evidence">
          {l(
            "Inspect the separate regression tests and misses →",
            "Ver otras pruebas y fallos →",
          )}
        </a>
      </section>
    </div>
  );
}
