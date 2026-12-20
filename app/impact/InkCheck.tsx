"use client";
import { useState } from "react";
import { ScanLine, RotateCw } from "lucide-react";
import { loadModel } from "../../lib/ink/model";
import { recognizePage } from "../../lib/ink/read";
import { useLanguage } from "../locale";

// Keep the cases and spacing fixed. Report all results, including no detection.
const pages = [
  ["5(x+2)=35", "5x+2=35"],
  ["1/5+1/2", "2/7"],
  ["9-(-3)+2", "9-3+2"],
  ["12+4*2", "16*2"],
];
const fonts = ["sans-serif", "serif", "monospace"];
type Trial = {
  src: string;
  reference: string[];
  output: string[];
  warnings: number;
  correct: boolean;
  tight: boolean;
  font: string;
};
function trial(
  reference: string[],
  font: string,
  tight: boolean,
  model: Float32Array,
): Trial {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 210;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#192847";
  ctx.font = "60px " + font;
  reference.forEach((line, i) => {
    let x = 30;
    for (const char of line) {
      const m = ctx.measureText(char);
      if (!Number.isFinite(m.actualBoundingBoxLeft)) throw Error();
      ctx.fillText(char, x + m.actualBoundingBoxLeft, 80 + 92 * i);
      x +=
        m.actualBoundingBoxLeft + m.actualBoundingBoxRight + (tight ? -3 : 12);
    }
  });
  const lines = recognizePage(
    ctx.getImageData(0, 0, canvas.width, canvas.height),
    model,
  );
  const output = lines.map((r) => r.latex);
  return {
    src: canvas.toDataURL(),
    reference,
    output,
    tight,
    font,
    warnings: lines.reduce((n, r) => n + r.unclear.length, 0),
    correct:
      reference.length === output.length &&
      reference.every((line, i) => line === output[i]),
  };
}
export default function InkCheck() {
  const { l } = useLanguage();
  const [data, set] = useState<Trial[]>([]),
    [busy, wait] = useState(false),
    [error, fail] = useState(false),
    [i, choose] = useState(0);
  async function test() {
    wait(true);
    fail(false);
    try {
      const weights = await loadModel();
      const all = [];
      for (const font of fonts) {
        for (const ref of pages) {
          all.push(
            trial(ref, font, false, weights),
            trial(ref, font, true, weights),
          );
        }
        await new Promise((r) => setTimeout(r, 0));
      }
      set(all);
      choose(0);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  const count = fonts.length * pages.length;
  return (
    <section id="reader" className="card lab inkCheck">
      <small className="eyebrow">
        <ScanLine />
        {l("On-device experiment", "Experimento en el dispositivo")}
      </small>
      <h2>
        {l(
          "Can a tiny gap change the diagnosis?",
          "¿Puede un espacio cambiar el diagnóstico?",
        )}
      </h2>
      <p>
        {l(
          "Try the same four problems in three system fonts. The browser scans each image twice, once with space between symbols and once with overlapping strokes. Every line must match the original text exactly.",
          "Prueba cuatro problemas en tres fuentes del sistema. El navegador lee cada imagen con los símbolos separados y otra vez con trazos superpuestos. Cada línea debe coincidir exactamente.",
        )}
      </p>
      <button disabled={busy} onClick={test} className="primary mt-4">
        <RotateCw />
        {busy
          ? l("Reading…", "Leyendo…")
          : l("Scan 24 images", "Leer 24 imágenes")}
      </button>
      {error && (
        <p role="alert">
          {l(
            "The reader could not start. Reload and try again.",
            "El lector no pudo iniciarse. Recarga la página.",
          )}
        </p>
      )}
      {data.length > 0 && (
        <div className="inkResult" aria-live="polite">
          <div className="inkPair">
            {[false, true].map((tight, k) => {
              const item = data[i * 2 + k];
              return (
                <article key={k}>
                  <small>
                    {tight
                      ? l("Overlapping strokes", "Trazos superpuestos")
                      : l("Separated symbols", "Símbolos separados")}
                  </small>
                  <b>
                    {data.filter((t) => t.tight === tight && t.correct).length}{" "}
                    / {count} {l("exact images", "imágenes exactas")}
                  </b>
                  <img src={item.src} alt={item.reference.join(" • ")} />
                  <small>{l("Reader output", "Lectura")}</small>
                  <code>
                    {item.output.join(" · ") ||
                      l("No lines found", "Sin líneas")}
                  </code>
                  <p>
                    {item.correct
                      ? l("Exact match", "Coincidencia exacta")
                      : l("Mismatch", "No coincide")}{" "}
                    · {l("Warnings", "Avisos")} {item.warnings}
                  </p>
                </article>
              );
            })}
          </div>
          <label>
            {l("Inspect a pair", "Inspecciona un par")}{" "}
            <select value={i} onChange={(e) => choose(Number(e.target.value))}>
              {data
                .filter((t) => !t.tight)
                .map((t, j) => (
                  <option key={j} value={j}>
                    {j + 1}. {t.font} · {t.reference[0]}
                  </option>
                ))}
            </select>
          </label>
          <p>
            {l(
              "Look for a mismatch with no warning. Even a confident reader can be wrong, so students can edit every line before the math check.",
              "Busca un error sin aviso. El lector puede equivocarse aunque parezca seguro, por eso el estudiante puede editar cada línea.",
            )}
          </p>
        </div>
      )}
      <p className="method">
        {l(
          "This tests synthetic text on this device. Results depend on available fonts. The two-layer convolutional network learned 18 symbol classes from 21,600 synthetic glyphs. We have no accuracy estimate for real student handwriting.",
          "Esta prueba usa texto sintético del dispositivo. Los resultados dependen de las fuentes. La red de dos capas convolucionales aprendió 18 símbolos a partir de 21 600 imágenes sintéticas. No tenemos una estimación para escritura real.",
        )}
      </p>
    </section>
  );
}
