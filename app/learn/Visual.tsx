"use client";
import { Plus, Minus, ArrowLeft, ArrowRight } from "lucide-react";
import { useLanguage } from "../locale";
import type { Move, Activity } from "../../lib/lessons";
const list = (count: number) => Array.from({ length: count }, (_, i) => i);
function Scale({ left, right }: { left: number; right: number }) {
  const { l } = useLanguage();
  const drop = (left - right) * 6;
  return (
    <svg
      className="mathScale"
      viewBox="0 0 336 175"
      role="img"
      aria-label={
        left === right
          ? l("Level", "Equilibrada")
          : left > right
            ? l("Left side lower", "Lado izquierdo más bajo")
            : l("Right side lower", "Lado derecho más bajo")
      }
    >
      <path
        d="M168 64L144 155H192Z"
        fill="#b7c6ec"
        stroke="#425582"
        strokeWidth={3}
      />
      <path
        d="M130 157h76"
        stroke="#24375e"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <line
        x1={77}
        y1={64 + drop}
        x2={259}
        y2={64 - drop}
        stroke="#23385f"
        strokeWidth={7}
        strokeLinecap="round"
      />
      {[left, right].map((n, i) => (
        <g
          key={i}
          transform={
            "translate(" +
            (77 + i * 182) +
            " " +
            (64 + (i ? -drop : drop)) +
            ")"
          }
        >
          <path
            d="M-57 61L0 0L57 61"
            stroke="#405271"
            strokeWidth={2}
            fill="none"
          />
          {list(n).map((j) => (
            <rect
              key={j}
              x={-28 + 19 * (j % 3)}
              y={44 - 17 * Math.floor(j / 3)}
              width="17"
              height="16"
              rx={4}
              fill={i ? "#067d6d" : "#4a50d4"}
              stroke="#19294a"
            />
          ))}
          <path
            d="M-58 62H58L47 73H-47Z"
            fill="#e6edff"
            stroke="#263858"
            strokeWidth={3}
          />
          <circle r="5" fill="#fff" stroke="#24375e" strokeWidth={3} />
        </g>
      ))}
      <circle
        cx="168"
        cy="64"
        r="8"
        fill="#f3b752"
        stroke="#24375e"
        strokeWidth={3}
      />
    </svg>
  );
}
export default function Visual({
  task,
  move,
  act,
  done,
}: {
  task: Activity;
  move: Move;
  act: (m: Move) => void;
  done: boolean;
}) {
  const { a, b, skill, items } = task;
  const { values: v, selected: s } = move;
  const { l } = useLanguage();
  function toggle(i: number, single = false) {
    act({
      ...move,
      selected: single
        ? [i]
        : s.includes(i)
          ? s.filter((t) => t !== i)
          : [...s, i],
    });
  }
  function counter(i: number, label: string, min = 1, max = 6) {
    const change = (d: number) =>
      act({ ...move, values: v.map((n, j) => (j === i ? n + d : n)) });
    return (
      <div className="adjust">
        <span>{label}</span>
        <div>
          <button
            type="button"
            aria-label={l("Decrease ", "Reducir ") + label}
            disabled={v[i] <= min}
            onClick={() => change(-1)}
          >
            <Minus />
          </button>
          <output aria-label={label}>{v[i]}</output>
          <button
            type="button"
            aria-label={l("Increase ", "Aumentar ") + label}
            disabled={v[i] >= max}
            onClick={() => change(1)}
          >
            <Plus />
          </button>
        </div>
      </div>
    );
  }
  const dots = (num: number, round = true) =>
    list(num).map((k) => (
      <span key={k} className={round ? "pieceDot" : "pieceSquare"} />
    ));
  switch (skill) {
    case 0:
      return (
        <div className="packs">
          {list(a).map((i) => (
            <div key={i} className="pack">
              <span>
                {l("Pack ", "Grupo ")}
                {i + 1}
              </span>
              {[0, 1].map((j) => {
                const id = 2 * i + j;
                return (
                  <button
                    type="button"
                    key={id}
                    aria-label={
                      l("Pack ", "Grupo ") +
                      (i + 1) +
                      (j ? l(" dots", " puntos") : l(" bar", " barra"))
                    }
                    aria-pressed={s.includes(id)}
                    onClick={() => toggle(id)}
                  >
                    <span className="stock">
                      {j ? dots(b) : <span className="longBlock" />}
                    </span>
                    {!s.includes(id) && <Plus />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      );
    case 1:
      return (
        <div className="strips">
          {[a, b].map((unit, i) => (
            <section key={unit}>
              <div className="stripTitle">
                <b>1 / {unit}</b>{" "}
                {counter(
                  i,
                  i
                    ? l("Parts below", "Partes abajo")
                    : l("Parts above", "Partes arriba"),
                )}
              </div>
              <div
                className="strip"
                role="img"
                aria-label={
                  unit * v[i] +
                  l(" equal parts, shaded ", " partes iguales, sombreadas ") +
                  v[i]
                }
              >
                {list(unit).map((j) => (
                  <div key={j} className={j ? "" : "colored"}>
                    {list(v[i]).map((k) => (
                      <span key={k} />
                    ))}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      );
    case 4:
      return (
        <>
          <Scale left={v[0]} right={v[1]} />
          <div className="adjustPair">
            {counter(0, l("Left", "Izquierda"), 0)}
            {counter(1, l("Right", "Derecha"), 0)}
          </div>
        </>
      );
    case 2: {
      const tip = 178 + a * 24,
        back = tip + (s[0] || 0) * Math.abs(a) * 24;
      return (
        <>
          <svg
            viewBox="0 0 356 135"
            role="img"
            aria-label={
              a < 0
                ? l("The move points left", "El movimiento va a la izquierda")
                : l("The move points right", "El movimiento va a la derecha")
            }
          >
            <path d="M10 71H346" stroke="#435675" strokeWidth="2" />
            {list(15).map((i) => (
              <line
                key={i}
                x1={i * 24 + 10}
                x2={i * 24 + 10}
                y1="65"
                y2="78"
                stroke="#435675"
                strokeWidth={2}
              />
            ))}
            <path
              d={
                "M178 44H" +
                tip +
                "m" +
                -Math.sign(a) * 10 +
                " -9L" +
                tip +
                " 44l" +
                -Math.sign(a) * 10 +
                " 9"
              }
              fill="none"
              stroke="#4942d2"
              strokeWidth={5}
              strokeLinecap="round"
            />
            <circle cx={178} cy={71} r={6} fill="#152344" />
            {s.length > 0 && (
              <path
                d={
                  "M" +
                  tip +
                  " 98H" +
                  back +
                  "m" +
                  -s[0] * 10 +
                  " -9L" +
                  back +
                  " 98l" +
                  -s[0] * 10 +
                  " 9"
                }
                fill="none"
                stroke="#007460"
                strokeWidth={5}
                strokeLinecap="round"
              />
            )}
            <text
              x={178}
              y={22}
              textAnchor="middle"
              fill="#172746"
              fontSize="14"
            >
              {l("Start", "Inicio")}
            </text>
          </svg>
          <div className="boardButtons">
            {[-1, 1].map((i) => (
              <button
                type="button"
                key={i}
                aria-pressed={s[0] === i}
                onClick={() => toggle(i, true)}
              >
                {i === -1 ? (
                  <>
                    <ArrowLeft />
                    {l("Left", "Izquierda")}
                  </>
                ) : (
                  <>
                    {l("Right", "Derecha")}
                    <ArrowRight />
                  </>
                )}
              </button>
            ))}
          </div>
        </>
      );
    }
    case 3:
      return (
        <div className="precedence">
          {items!.map((x, i) =>
            i % 2 ? (
              <button
                type="button"
                key={i}
                aria-pressed={s[0] === i}
                onClick={() => toggle(i, true)}
              >
                {x}
              </button>
            ) : (
              <b key={i} className={Math.abs(i - s[0]) === 1 ? "picked" : ""}>
                {x}
              </b>
            ),
          )}
        </div>
      );
    case 16:
      return done ? (
        <div className="stock bundle">
          <div className="rod">{dots(10, false)}</div>
          {dots(a - 10, false)}
        </div>
      ) : (
        <div className="units">
          {list(a).map((i) => (
            <button
              type="button"
              key={i}
              aria-label={l("Unit ", "Unidad ") + (1 + i)}
              aria-pressed={s.includes(i)}
              onClick={() => toggle(i)}
            >
              <span className="pieceSquare" />
            </button>
          ))}
        </div>
      );
    case 5:
      return (
        <div className="terms">
          {items!.map((x, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={s.includes(i)}
              onClick={() => toggle(i)}
            >
              {x}
            </button>
          ))}
        </div>
      );
    case 6:
      return (
        <div className="chains">
          {[a, b].map((power, i) => (
            <div key={i}>
              <div className="factorChain">
                <b>
                  m<sup>{power}</sup>
                </b>
                <span>→</span>
                {list(v[i]).map((j) => (
                  <span key={j}>{j > 0 ? "· " : ""}m</span>
                ))}
              </div>
              {counter(
                i,
                i
                  ? l("Second chain", "Segunda cadena")
                  : l("First chain", "Primera cadena"),
              )}
            </div>
          ))}
        </div>
      );
    case 14:
      return (
        <>
          <div
            className="stock recipe"
            role="img"
            aria-label={l(
              "Original batch of " + a + " circles and " + b + " squares",
              "Lote original de " + a + " círculos y " + b + " cuadrados",
            )}
          >
            {l("Original", "Original")}
            {dots(a)}
            {dots(b, false)}
          </div>
          <div className="stock">{dots(v[0])}</div>
          <div className="stock">{dots(v[1], false)}</div>
          <div className="adjustPair">
            {counter(0, l("Circles", "Círculos"))}
            {counter(1, l("Squares", "Cuadrados"))}
          </div>
        </>
      );
    case 15:
      return (
        <>
          <div
            className="rug"
            role="img"
            aria-label={l("Target ", "Objetivo ") + a + " × " + b}
          >
            {list(30).map((i) => (
              <span
                key={i}
                className={
                  i % 6 < v[0] && Math.floor(i / 6) < v[1] ? "covered" : ""
                }
              />
            ))}
            <div style={{ width: (a * 100) / 6 + "%", height: b * 20 + "%" }} />
          </div>
          <div className="adjustPair">
            {counter(0, l("Columns", "Columnas"))}
            {counter(1, l("Rows", "Filas"), 1, 5)}
          </div>
        </>
      );
    case 13:
      return (
        <div className="stacks">
          {v.map((num, i) => (
            <button
              type="button"
              key={i}
              aria-label={
                l("Stack ", "Pila ") +
                (i + 1) +
                ", " +
                num +
                l(" blocks", " bloques")
              }
              aria-pressed={move.source === i}
              disabled={
                move.source == null ? num === 0 : num >= 6 && move.source !== i
              }
              onClick={() => {
                if (move.source == null || move.source === i)
                  act({ ...move, source: move.source === i ? undefined : i });
                else
                  act({
                    selected: [],
                    values: v.map(
                      (n, k) => n + (k === i ? 1 : k === move.source ? -1 : 0),
                    ),
                  });
              }}
            >
              {list(num).map((k) => (
                <span key={k} />
              ))}
              <b>{num}</b>
            </button>
          ))}
        </div>
      );
    case 24: {
      const x = 46 + v[0] * 40,
        y = 132 - v[1] * 32,
        bx = 46 + a * 40,
        by = 132 - b * 32;
      return (
        <>
          <svg
            className="walkPlot"
            viewBox="0 0 332 264"
            role="img"
            aria-label={l("Target B at ", "Objetivo B en ") + a + ", " + b}
          >
            {list(7).map((i) => (
              <path
                key={i}
                d={"M" + (46 + i * 40) + " 36V228M46 " + (36 + i * 32) + "H286"}
                stroke="#c6d3ec"
                fill="none"
              />
            ))}
            <path
              d={"M46 132L" + bx + " " + by}
              stroke="#50679b"
              strokeDasharray="5 5"
              strokeWidth="2"
            />
            <path
              d={"M46 132H" + x + "V" + y}
              fill="none"
              stroke="#007360"
              strokeWidth="4"
            />
            <circle cx="46" cy="132" r="5" fill="#122445" />
            <circle cx={bx} cy={by} r="6" fill="#463ae8" />
            <circle
              cx={x}
              cy={y}
              r="10"
              fill="none"
              stroke="#ae4c11"
              strokeWidth="3"
            />
            <text x="17" y="139" fontWeight="bold">
              A
            </text>
            <text x={bx + 13} y={by + 4} fontWeight="bold">
              B
            </text>
          </svg>
          <div className="adjustPair">
            {counter(0, l("Run", "Avance"), 0)}
            {counter(1, l("Rise", "Subida"), -3, 3)}
          </div>
        </>
      );
    }
  }
}
