"use client";
import { useRef, useState } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { useLanguage } from "./locale";
import { MathLine } from "./MathRenderer";

export default function Notebook({
  submit,
  hidden,
}: {
  submit: (lines: string[]) => void;
  hidden: boolean;
}) {
  const { l } = useLanguage();
  const [rows, set] = useState(["", ""]);
  const [invalid, flag] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const lines = rows.map((s) => s.trim()).filter(Boolean);
  function update(next: string[], focus?: number) {
    if (next.length > 20 || next.some((row) => row.length > 200)) {
      flag(true);
      return;
    }
    flag(false);
    set(next);
    if (focus !== undefined)
      requestAnimationFrame(() => inputs.current[focus]?.focus());
  }
  function add() {
    if (rows.length < 20) update([...rows, ""], rows.length);
  }
  function check() {
    if (lines.length && !invalid) submit(lines);
  }
  return (
    <section className="notebook" hidden={hidden}>
      <h2>{l("Your work", "Tu trabajo")}</h2>
      <p id="noteHelp">
        {l(
          "Type one step per line or paste several at once.",
          "Escribe un paso por línea o pega varios a la vez.",
        )}
      </p>
      <div className="noteSheet">
        {rows.map((row, i) => (
          <div className="noteRow" key={i}>
            <b>{i + 1}</b>
            <div className="min-w-0">
              <input
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                aria-label={l("Step ", "Paso ") + (i + 1)}
                aria-describedby="noteHelp"
                value={row}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                placeholder={
                  i === 0
                    ? l("Original problem", "Problema original")
                    : l("Next step", "Siguiente paso")
                }
                onChange={(e) =>
                  update(rows.map((s, n) => (n === i ? e.target.value : s)))
                }
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  if (e.ctrlKey || e.metaKey) check();
                  else if (i + 1 < rows.length) inputs.current[i + 1]?.focus();
                  else if (row.trim()) add();
                }}
                onPaste={(e) => {
                  const text = e.clipboardData.getData("text");
                  if (!/[\r\n]/.test(text)) return;
                  e.preventDefault();
                  const pasted = text
                    .split(/[\r\n]+/)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (!pasted.length) return;
                  let end = i + 1;
                  while (
                    end < rows.length &&
                    end < i + pasted.length &&
                    !rows[end].trim()
                  )
                    end++;
                  update(
                    [...rows.slice(0, i), ...pasted, ...rows.slice(end)],
                    i + pasted.length - 1,
                  );
                }}
              />
              {row.trim() && <MathLine s={row} />}
            </div>
            {rows.length > 1 && (
              <button
                aria-label={l("Remove step ", "Eliminar paso ") + (i + 1)}
                onClick={() =>
                  update(
                    rows.filter((_, n) => n !== i),
                    Math.min(i, rows.length - 2),
                  )
                }
              >
                <X size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
      {invalid && (
        <p role="alert">
          {l(
            "That edit exceeds 20 lines or 200 characters per line. Shorten it and try again.",
            "El cambio supera 20 líneas o 200 caracteres por línea. Acórtalo e inténtalo de nuevo.",
          )}
        </p>
      )}
      <div className="actions">
        <button disabled={rows.length >= 20} onClick={add}>
          <Plus size={18} />
          {l("Add line", "Añadir línea")}
        </button>
        <button
          className="primary"
          disabled={!lines.length || invalid}
          onClick={check}
        >
          {l("Check steps", "Revisar pasos")}
          <ArrowRight size={18} />
        </button>
      </div>
    </section>
  );
}
