"use client";
import { useState, useEffect, useRef } from "react";
import { RotateCw, FlaskConical } from "lucide-react";
import { skills } from "../../lib/taxonomy";
import type { Report } from "../../lib/evaluation";
import { useLanguage } from "../locale";
import { useApi } from "../shared";
export default function Evidence() {
  const { l, tr } = useLanguage();
  const { run, notice, busy } = useApi();
  const [data, set] = useState<Report>(),
    [runs, count] = useState(0);
  const started = useRef(false);
  function test() {
    run("evaluate", {}, (r) => {
      set(r);
      count((n) => n + 1);
    });
  }
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      test();
    }
  }, []);
  const label = (i: number) =>
    i < 0 ? l("Valid work", "Trabajo válido") : tr(skills[i][0]);
  return (
    <section id="evidence" className="card lab">
      <div className="row">
        <div>
          <small className="eyebrow">
            <FlaskConical />
            {l("Live model check", "Prueba del modelo")}
          </small>
          <h2>
            {l(
              "Can it spot where the math changed?",
              "¿Detecta dónde cambió el cálculo?",
            )}
          </h2>
        </div>
        <button className="primary" disabled={busy} onClick={test}>
          <RotateCw />
          {l("Run tests again", "Repetir pruebas")}
        </button>
      </div>
      {notice}
      {data && (
        <>
          <div className="scores" aria-live="polite">
            {[
              [
                data.correctSteps,
                data.rows.length,
                l("Correct stopping points", "Puntos de parada correctos"),
                l(
                  "Includes valid work with no errors.",
                  "Incluye trabajos sin errores.",
                ),
              ],
              [
                data.labels,
                data.errors,
                l(
                  "Correct specific labels",
                  "Categorías específicas correctas",
                ),
                l(
                  "General checks earn no credit.",
                  "Las revisiones generales no cuentan como aciertos.",
                ),
              ],
              [
                data.checked,
                data.issued,
                l("Approved feedback sets", "Conjuntos de pistas aprobados"),
                l(
                  "Question and hints passed the wording check.",
                  "La pregunta y las pistas pasaron el filtro.",
                ),
              ],
            ].map(([value, total, title, note], i) => (
              <div key={i}>
                <strong>
                  {value}
                  <span> / {total}</span>
                </strong>
                <b>{title}</b>
                <p>{note}</p>
              </div>
            ))}
          </div>
          <div className="modelNote">
            <b>{l("Where it needs help", "Dónde necesita ayuda")}</b>
            <p>
              {l(
                `The classifier deferred on ${data.deferred} of ${data.errors} errors. Two arithmetic cases received a general check that happened to share the expected label. Counting those as correct would overstate performance. All deferrals are marked below.`,
                `El clasificador se abstuvo en ${data.deferred} de ${data.errors} errores. Dos revisiones generales coincidieron por casualidad con la etiqueta aritmética. Contarlas inflaría el resultado. Se marcan todas las abstenciones abajo.`,
              )}
            </p>
            <a href="/review">
              {l(
                "Try a blind review of six cases →",
                "Revisar seis casos a ciegas →",
              )}
            </a>
          </div>
          <details>
            <summary>
              {l("Inspect all test cases", "Inspeccionar todos los casos")} ·{" "}
              {data.rows.length}
            </summary>
            <div className="tableScroll" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {[
                      "#",
                      l("Expected", "Esperado"),
                      l("Predicted", "Predicción"),
                      l("Expected step", "Paso esperado"),
                      l("Detected step", "Paso detectado"),
                    ].map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr
                      key={r.caseId}
                      className={
                        r.deferred ||
                        r.expected !== r.predicted ||
                        r.index !== r.found
                          ? "review"
                          : ""
                      }
                    >
                      <td>{r.caseId}</td>
                      <td>{label(r.expected)}</td>
                      <td>
                        {r.deferred
                          ? l("General check", "Revisión general")
                          : label(r.predicted)}
                      </td>
                      <td>{r.index < 0 ? "—" : r.index + 1}</td>
                      <td>{r.found < 0 ? "—" : r.found + 1}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <p className="method">
            {l("Run", "Prueba")} {runs} · {data.trainingSize}{" "}
            {l(
              "synthetic training pairs across six labels. This fixed development set uses separate, hand-authored cases. We used it to refine the fallback. It tests the demo logic only. It cannot establish OCR accuracy, classroom effectiveness or performance on unseen student work.",
              "pares sintéticos de entrenamiento en seis categorías. Los casos de desarrollo se escribieron por separado y sirvieron para ajustar la respuesta general. Esta prueba solo evalúa la demo. No mide el reconocimiento de escritura, el impacto educativo ni el rendimiento con estudiantes reales.",
            )}
          </p>
        </>
      )}
    </section>
  );
}
