"use client";
import { ScanLine, LockKeyhole, PencilLine } from "lucide-react";
import { useLanguage } from "./locale";
import type { Box } from "../lib/ink/read";
export type Extracted = {
  latex: string;
  box?: Box;
  confidence?: number;
  unclear?: number[];
};
export function ScanView({
  src,
  lines,
  current,
  error,
  fixed,
  local,
  sample,
  editing,
}: {
  src: string;
  lines: Extracted[];
  current: number;
  error: number;
  fixed: boolean;
  local: boolean;
  sample: boolean;
  editing: boolean;
}) {
  const { l } = useLanguage();
  return (
    <>
      <div className="scanFrame">
        <img
          src={src}
          alt={
            sample
              ? l(
                  "Synthetic handwritten math sample",
                  "Muestra sintética de matemáticas manuscritas",
                )
              : l("Your math work", "Tu trabajo de matemáticas")
          }
        />
        {lines.map(({ box }, i) => {
          if (!box || (!editing && i !== error)) return null;
          const [x, y, w, h] = box;
          const style = {
            left: Math.max(0, 100 * x - 1.5) + "%",
            top: Math.max(0, 100 * y - 2.5) + "%",
            width: Math.min(100 - x * 100, 100 * w + 3) + "%",
            height: Math.min(100 - y * 100, 100 * h + 5) + "%",
          };
          return (
            <span
              key={i}
              style={style}
              aria-hidden="true"
              className={
                "scanRegion " +
                (editing
                  ? i === current
                    ? "selected"
                    : ""
                  : fixed
                    ? "repaired"
                    : "flagged")
              }
            />
          );
        })}
      </div>
      {lines.length ? (
        <div className="scanDetails">
          <small>
            <ScanLine />
            {local
              ? l("On-device reader", "Lector local")
              : l("Connected reader", "Lector conectado")}{" "}
            · {lines.length} {l("lines detected", "líneas detectadas")}
          </small>
          {sample && (
            <p>
              {l(
                "Synthetic sample. The reader processes the pixels when you open it.",
                "Muestra sintética. El lector procesa la imagen al abrirla.",
              )}
            </p>
          )}
          {editing && local && (
            <p>
              {l(
                "Check every line, especially x, signs and fractions. A reader can miss marks even if a line looks complete.",
                "Revisa cada línea, en especial la x, los signos y las fracciones. Pueden faltar símbolos aunque la línea parezca completa.",
              )}
            </p>
          )}
        </div>
      ) : (
        <small>
          <PencilLine />
          {sample
            ? l(
                "Reader unavailable. Using a prepared sample.",
                "Lector no disponible. Se usa la muestra preparada.",
              )
            : l(
                "Enter the steps manually or rotate the image and try again.",
                "Escribe los pasos o gira la imagen e inténtalo de nuevo.",
              )}
        </small>
      )}
      {local && !sample && (
        <small className="mt-3">
          <LockKeyhole />
          {l(
            "Image stays on this device. Checking sends the edited math to the server.",
            "La imagen queda aquí. Al revisar se envían los cálculos editados al servidor.",
          )}
        </small>
      )}
    </>
  );
}
