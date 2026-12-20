"use client";
import { useLanguage } from "../locale";
import { useRef, useState } from "react";
import { MathLine } from "../shared";
import { NotebookPen } from "lucide-react";
const buttons = [
  ["a⁄b", "Fraction", "()/()"],
  ["x²", "Square", "^2"],
  ["xⁿ", "Power", "^()"],
  ["√", "Square root", "√()"],
  ["±", "Plus or minus", "±"],
  ["≤", "Less than or equal", "≤"],
  ["≥", "Greater than or equal", "≥"],
  ["≠", "Not equal", "≠"],
  ["π", "Pi", "π"],
  ["( )", "Parentheses", "()"],
];
export function preview(s: string) {
  let text = s
    .replaceAll("*", "\\times ")
    .replaceAll("π", "\\pi ")
    .replaceAll("≤", "\\le ")
    .replaceAll("≥", "\\ge ")
    .replaceAll("≠", "\\ne ")
    .replaceAll("±", "\\pm ");
  for (let i = 0; i < 5; i++) {
    const before = text;
    text = text
      .replace(/\(([^()]*)\)\/\(([^()]*)\)/g, "\\frac{$1}{$2}")
      .replace(/√\(([^()]*)\)/g, "\\sqrt{$1}")
      .replace(/\^\(([^()]*)\)/g, "^{$1}");
    if (before === text) break;
  }
  return text
    .replace(/(\d+)\/(\d+)/g, "\\frac{$1}{$2}")
    .replace(/\^(\d+)/g, "^{$1}");
}
export default function Editor({
  busy,
  index,
  submit,
  demo,
}: {
  busy: boolean;
  index: number;
  submit: (answer: string, steps: string[]) => void;
  demo: boolean;
}) {
  const { es, l, tr } = useLanguage();
  const [lines, set] = useState(["", "", "", ""]),
    [pad, toggle] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]),
    active = useRef(3);
  function edit(i: number, s: string) {
    set((prev) => prev.map((l, j) => (i === j ? s : l)));
  }
  function insert(token: string) {
    const i = pad ? active.current : 3,
      input = refs.current[i]!;
    const left = input.selectionStart ?? 0,
      right = input.selectionEnd ?? left,
      selected = lines[i].slice(left, right);
    const template =
      selected && token.startsWith("^")
        ? "(" + selected + ")" + token
        : token.replace("()", "(" + selected + ")");
    const pos = template.indexOf("()"),
      caret = left + (pos < 0 ? template.length : pos + 1);
    const next = lines[i].slice(0, left) + template + lines[i].slice(right);
    if (next.length > 200) return;
    edit(i, next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(caret, caret);
    });
  }
  function field(i: number) {
    const label =
      i === 3
        ? l("Your answer", "Tu respuesta")
        : l("Step ", "Paso ") + (i + 1);
    return (
      <div key={i} className={index === i ? "flagged" : ""}>
        <input
          ref={(el) => {
            refs.current[i] = el;
          }}
          onFocus={() => (active.current = i)}
          aria-label={label}
          placeholder={label}
          maxLength={200}
          required={i === 3}
          value={lines[i]}
          autoComplete="off"
          onChange={(e) => edit(i, e.target.value)}
        />
        {lines[i] && <MathLine s={preview(lines[i])} />}
      </div>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) submit(lines[3], pad ? lines.slice(0, 3) : []);
      }}
    >
      <fieldset disabled={busy}>
        <div className="row">
          <b>{l("Show your thinking", "Muestra tu razonamiento")}</b>
          <button
            type="button"
            className="quiet"
            aria-pressed={pad}
            onClick={() => {
              active.current = pad ? 3 : 0;
              toggle(!pad);
            }}
          >
            <NotebookPen />
            {l("Scratchpad", "Borrador")}{" "}
            {pad ? l("on", "activo") : l("off", "inactivo")}
          </button>
        </div>
        <div className="symbols">
          {buttons.map(([label, title, token], i) => (
            <button
              key={title}
              title={
                es
                  ? [
                      "Fracción",
                      "Cuadrado",
                      "Potencia",
                      "Raíz cuadrada",
                      "Más o menos",
                      "Menor o igual",
                      "Mayor o igual",
                      "Distinto",
                      "Pi",
                      "Paréntesis",
                    ][i]
                  : title
              }
              aria-label={
                es
                  ? [
                      "Fracción",
                      "Cuadrado",
                      "Potencia",
                      "Raíz cuadrada",
                      "Más o menos",
                      "Menor o igual",
                      "Mayor o igual",
                      "Distinto",
                      "Pi",
                      "Paréntesis",
                    ][i]
                  : title
              }
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(token)}
            >
              {label}
            </button>
          ))}
        </div>
        {pad && (
          <div className="scratch">
            <p>
              {demo
                ? l(
                    "Each line should be another expression for the requested number.",
                    "Cada línea debe representar el número solicitado.",
                  )
                : l(
                    "Show up to three intermediate calculations.",
                    "Escribe hasta tres cálculos intermedios.",
                  )}
            </p>
            {[0, 1, 2].map(field)}
          </div>
        )}
        <div className="answer">
          {field(3)}
          <button className="primary" disabled={!lines[3].trim()}>
            {l("Check", "Verificar")}
          </button>
        </div>
        <small>
          {l(
            "Enter a number or a calculation. Press Enter to check.",
            "Escribe un número o cálculo. Pulsa Intro para verificar.",
          )}
        </small>
      </fieldset>
    </form>
  );
}
