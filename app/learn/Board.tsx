"use client";
import { useRef, useState, useMemo } from "react";
import {
  ArrowRight,
  RotateCcw,
  CircleCheck,
  Lightbulb,
  Shapes,
  ChevronDown,
} from "lucide-react";
import { useLanguage } from "../locale";
import {
  makeActivity,
  lessons,
  hasLesson,
  type LessonID,
  type Copy,
} from "../../lib/lessons";
import Visual from "./Visual";

function Round({
  skill,
  variant,
  again,
  complete,
  back,
}: {
  skill: LessonID;
  variant: number;
  again: () => void;
  complete?: () => void;
  back?: () => void;
}) {
  const { l, es } = useLanguage();
  const pick = (v: Copy) => v[es ? 1 : 0];
  const task = useMemo(() => makeActivity(skill, variant), [skill, variant]);
  const [move, setMove] = useState(task.initial),
    [phase, setPhase] = useState(0),
    [prompt, setPrompt] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = [
    l("Build", "Construye"),
    l("Explain", "Explica"),
    l("Apply", "Aplica"),
  ];
  const options =
    (skill + variant) % 2
      ? [task.distractor, task.reason]
      : [task.reason, task.distractor];
  function advance(next: number) {
    setPhase(next);
    setPrompt(false);
    requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
  }
  function check() {
    if (!task.check(move)) {
      setPrompt(true);
      return;
    }
    advance(1);
  }
  const name = lessons.find((x) => x[0] === skill)![es ? 2 : 1];
  return (
    <div className="boardContent">
      <div className="boardBar">
        <div className="boardTrack">
          {stage.map((name, i) => (
            <span
              key={i}
              aria-current={phase === i ? "step" : undefined}
              className={i <= phase ? "filled" : ""}
            >
              <b>{phase > i ? <CircleCheck size={16} /> : i + 1}</b>
              {name}
            </span>
          ))}
        </div>
        <button
          className="boardReset"
          onClick={() => {
            setMove(task.initial);
            advance(0);
          }}
          aria-label={l("Reset board", "Reiniciar tablero")}
          title={l("Reset board", "Reiniciar tablero")}
        >
          <RotateCcw />
        </button>
      </div>
      <h2 tabIndex={-1} ref={heading}>
        {name}
      </h2>
      <p className="boardTask">{pick(task.task)}</p>
      <fieldset className="labVisual" aria-label={name} disabled={phase > 0}>
        <Visual
          task={task}
          move={move}
          act={(m) => {
            setMove(m);
            setPrompt(false);
          }}
          done={phase > 0}
        />
      </fieldset>
      <div className="boardGuide" aria-live="polite">
        {phase === 0 ? (
          <>
            {prompt && (
              <p className="boardTip">
                <Lightbulb />
                {pick(task.hint)}
              </p>
            )}
            <div className="boardFoot">
              <button className="primary" onClick={check}>
                {l("Check my model", "Revisar mi modelo")}
                <ArrowRight />
              </button>
              <button
                className="boardNudge"
                aria-expanded={prompt}
                onClick={() => setPrompt(!prompt)}
              >
                <Lightbulb />
                {prompt
                  ? l("Hide clue", "Ocultar pista")
                  : l("Get a clue", "Ver una pista")}
              </button>
            </div>
          </>
        ) : phase === 1 ? (
          <>
            <strong>{pick(task.question)}</strong>
            <div className="boardReasons">
              {options.map((o, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (o === task.reason) {
                      advance(2);
                      complete?.();
                    } else setPrompt(true);
                  }}
                >
                  {pick(o)}
                </button>
              ))}
            </div>
            {prompt && (
              <p className="boardTip">
                <Lightbulb />
                {pick(task.rethink)}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="boardWin">
              <CircleCheck />
              {pick(task.reason)}
            </p>
            <div className="boardFoot">
              {back ? (
                <button className="primary" onClick={back}>
                  {l("Back to my work", "Volver a mi trabajo")}
                  <ArrowRight />
                </button>
              ) : (
                <a className="primary" href={"/practice?skill=" + skill}>
                  {l("Try a new problem", "Probar otro ejercicio")}
                  <ArrowRight />
                </a>
              )}
              <button onClick={again}>
                {l("Another model", "Otro modelo")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
export function Board({
  skill,
  complete,
  back,
}: {
  skill: LessonID;
  complete?: () => void;
  back?: () => void;
}) {
  const [variant, next] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref}>
      <Round
        skill={skill}
        key={skill + "-" + variant}
        variant={variant}
        complete={complete}
        back={back}
        again={() => {
          next((variant + 1) % 3);
          ref.current?.scrollIntoView({ block: "nearest" });
        }}
      />
    </div>
  );
}

export function BoardHelp({
  skill,
  target,
}: {
  skill: number;
  target: string;
}) {
  const { l, es } = useLanguage();
  const [open, toggle] = useState(false);
  if (!hasLesson(skill)) return null;
  const title = lessons.find((t) => t[0] === skill)![es ? 2 : 1];
  return (
    <div className="boardHelp">
      <button type="button" aria-expanded={open} onClick={() => toggle(!open)}>
        <Shapes />
        <span>
          {l("Try it visually", "Explora el concepto")} · {title}
        </span>
        <ChevronDown />
      </button>
      {open && (
        <div className="inlineBoard">
          <Board
            skill={skill}
            back={() => {
              toggle(false);
              requestAnimationFrame(() => {
                const el = document.querySelector<HTMLInputElement>(target);
                el?.focus();
                el?.scrollIntoView({ block: "center" });
              });
            }}
          />
        </div>
      )}
    </div>
  );
}
