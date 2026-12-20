"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { X, ShieldCheck } from "lucide-react";
import { useLanguage } from "./locale";
import { MathLine } from "./MathRenderer";
import { update } from "../lib/bkt";
import { progressKey, read } from "../lib/device";
import { samples, skills } from "../lib/taxonomy";
export function Tour({
  step,
  children,
  done = false,
}: {
  step: number;
  children?: ReactNode;
  done?: boolean;
}) {
  const { l } = useLanguage(),
    path = usePathname();
  const titles = [
    l("Scan sample work", "Escanea una muestra"),
    l("Inspect the first misstep", "Revisa el primer error"),
    l("Try adaptive practice", "Prueba la práctica adaptativa"),
    l("Plan a class warm-up", "Prepara una actividad"),
  ];
  const notes = [
    l(
      "The sample is ready. Compare the handwriting with the editable lines.",
      "Compara la muestra con la transcripción editable.",
    ),
    l(
      "Only the first error is flagged. Explore the hints and the diagnosis below.",
      "Solo se marca el primer error. Explora el diagnóstico y las pistas.",
    ),
    done
      ? l(
          "Your response changed the mastery estimate. Open the class report next.",
          "Tu respuesta actualizó el dominio. Abre el informe de clase.",
        )
      : l(
          "Enter the missing value and check your reasoning to see mastery change.",
          "Completa el recuadro y comprueba cómo cambia el dominio.",
        ),
    done
      ? l(
          "Walkthrough complete. Try projecting the discussion questions.",
          "Recorrido completo. Proyecta las preguntas para debatir.",
        )
      : l(
          "Generate a five-minute activity from the top two patterns in this sample class.",
          "Genera una actividad de cinco minutos basada en los dos errores más frecuentes.",
        ),
  ];
  return (
    <section
      className="tour"
      aria-label={l("Judge walkthrough", "Recorrido para jueces")}
    >
      <div>
        <small>
          {l("Judge demo", "Demo para jueces")} · {step}/4
        </small>
        <div className="stepsBar" aria-hidden="true">
          {titles.map((t, i) => (
            <span key={t} className={i < step ? "filled" : ""} />
          ))}
        </div>
        <h2>{titles[step - 1]}</h2>
        <p>{notes[step - 1]}</p>
      </div>
      <div className="tourActions">{children}</div>
      <a
        className="closeTour"
        href={path}
        aria-label={l("Exit walkthrough", "Salir del recorrido")}
      >
        <X size={18} />
      </a>
    </section>
  );
}
const pct = (p: number) => (p * 100).toFixed(1) + "%";
export function Bkt({
  prior,
  after,
  ok,
}: {
  prior: number;
  after?: number;
  ok?: boolean;
}) {
  const { l } = useLanguage();
  return (
    <div className="bkt">
      <b>
        {l("Bayesian knowledge tracing", "Seguimiento bayesiano del dominio")}
      </b>
      <MathLine
        s={String.raw`q=\frac{p\,P(r\mid L)}{p\,P(r\mid L)+(1-p)\,P(r\mid \neg L)}`}
      />
      <MathLine s={String.raw`P(L_n)=q+(1-q)\times0.12`} />
      <p>
        {l(
          "p is prior mastery. q is mastery after observing the response. Slip 10%, guess 20%, learning 12%.",
          "p es el dominio previo y q la estimación tras la respuesta. Desliz 10 %, acierto al azar 20 %, aprendizaje 12 %.",
        )}
      </p>
      {after === undefined ? (
        <p>
          {l("Projected next attempt", "Proyección del siguiente intento")} ·{" "}
          {pct(prior)} → {pct(update(prior, true))}{" "}
          {l("if correct", "si aciertas")} / {pct(update(prior, false))}{" "}
          {l("if missed", "si fallas")}
        </p>
      ) : (
        <strong>
          {ok
            ? l("Correct", "Acierto")
            : l("Needs practice", "Necesita práctica")}{" "}
          · {pct(prior)} → {pct(after)}
        </strong>
      )}
    </div>
  );
}
export type Extracted = { latex: string; confidence?: number };
export function Explain({
  match,
  sample,
  work,
  scan,
  skill,
  judge,
  index,
  demo,
  taxonomyId,
  passed,
  uncertain,
  scope,
  change,
}: {
  match?: {
    similarity: number;
    uncertain: boolean;
    source?: "operation" | "similarity";
  };
  sample: number;
  work: string[];
  scan: Extracted[];
  skill: number;
  judge: boolean;
  index: number;
  demo: boolean;
  taxonomyId: string;
  passed: boolean;
  uncertain: boolean;
  scope: string;
  change?: { prior: number; after: number; ok: boolean };
}) {
  const { l, tr } = useLanguage();
  const initial = Number(read(progressKey(scope, "mastery" + skill)) ?? 0.2);
  return (
    <details className="explain">
      <summary>
        {l("How AI Diagnosed This", "Cómo se hizo el diagnóstico")}
      </summary>
      <p>
        {demo
          ? l(
              "Demo · Math check + trained classifier",
              "Demo · Verificación y clasificación entrenada",
            )
          : l("Model-assisted review", "Revisión con IA")}{" "}
        ·{" "}
        {index > 0
          ? l(
              "The first change that failed the check was between steps ",
              "El primer cambio que no pasó la revisión fue entre los pasos ",
            ) +
            index +
            l(" and ", " y ") +
            (index + 1)
          : l(
              "The opening statement failed the check.",
              "La primera línea no pasó la revisión.",
            )}
      </p>

      {match && (
        <div className="modelNote">
          <b>
            {match.uncertain
              ? l("No reliable category", "Sin categoría fiable")
              : l("Closest pattern · ", "Patrón más cercano · ") +
                tr(skills[skill][0])}
          </b>
          <p>
            {l(
              "The classifier checks mathematical patterns in adjacent lines and compares less explicit changes with synthetic examples.",
              "El clasificador revisa patrones matemáticos entre líneas y compara cambios menos claros con ejemplos sintéticos.",
            )}
          </p>
          <p>
            {match.source === "operation" ? (
              l(
                "Matched a mathematical operation.",
                "Coincidió con una operación matemática.",
              )
            ) : (
              <>
                {l("Top similarity", "Similitud máxima")} · {match.similarity}
                /100.{" "}
                {l(
                  "This score describes resemblance.",
                  "Este puntaje describe el parecido.",
                )}
              </>
            )}
          </p>
          <a href="/impact#evidence" target="_blank" rel="noreferrer">
            {l("See model tests ↗", "Ver las pruebas ↗")}
          </a>
        </div>
      )}
      <b>{l("Transcription and confidence", "Transcripción y confianza")}</b>
      {(sample >= 0
        ? samples[sample].slice(2).map((latex): Extracted => ({ latex }))
        : scan.length
          ? scan
          : work.map((latex): Extracted => ({ latex }))
      ).map(({ latex, confidence }, i) => (
        <div key={i} className="evidence">
          <code>{latex}</code>
          <small>
            {sample >= 0 && work[i] === latex
              ? l(
                  "100% reference match · prepared sample",
                  "100 % de coincidencia · muestra preparada",
                )
              : confidence != null
                ? l("OCR estimate ", "Estimación OCR ") + pct(confidence)
                : l("Confidence unavailable", "Confianza no disponible")}
            {work[i] !== latex && l(" · edited", " · editado")}
          </small>
        </div>
      ))}
      <p>
        {l("Taxonomy ID", "Código de clasificación")}{" "}
        <code>
          {uncertain ? l("Unclassified", "Sin clasificar") : taxonomyId}
        </code>
      </p>
      {passed && (
        <b className="safety">
          <ShieldCheck />
          {l(
            "Passed: 0 final answers leaked",
            "Control superado: ninguna respuesta final revelada",
          )}
        </b>
      )}
      <small>
        {l(
          "Checked the question and three hints against approved guidance for this skill.",
          "Se verificaron la pregunta y las tres pistas con las guías aprobadas.",
        )}
      </small>
      {!uncertain && (
        <Bkt
          prior={
            change?.prior ??
            (judge || !(initial >= 0 && initial <= 1) ? 0.2 : initial)
          }
          after={change?.after}
          ok={change?.ok}
        />
      )}
    </details>
  );
}
