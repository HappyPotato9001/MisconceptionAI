"use client";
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
    const label = i === 3 ? "Your answer" : "Step " + (i + 1);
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
          <b>Show your thinking</b>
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
            Scratchpad {pad ? "on" : "off"}
          </button>
        </div>
        <div className="symbols">
          {buttons.map(([label, title, token]) => (
            <button
              key={title}
              title={title}
              aria-label={title}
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
                ? "Each line should be another expression for the requested number."
                : "Show up to three intermediate calculations."}
            </p>
            {[0, 1, 2].map(field)}
          </div>
        )}
        <div className="answer">
          {field(3)}
          <button className="primary" disabled={!lines[3].trim()}>
            Check
          </button>
        </div>
        <small>Enter a number or a calculation. Press Enter to check.</small>
      </fieldset>
    </form>
  );
}
