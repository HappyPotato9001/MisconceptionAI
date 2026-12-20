"use client";
import { useState, useEffect } from "react";
import {
  Shapes,
  Scale,
  ChartPie,
  TrendingUp,
  ChevronsLeftRight,
  Parentheses,
  Grid2x2,
  Layers,
  Box,
  FlaskConical,
  ChartColumn,
  SquareDashed,
  Check,
} from "lucide-react";
import { lessons, hasLesson, type LessonID } from "../../lib/lessons";
import { read, save } from "../../lib/device";
import { useLanguage } from "../locale";
import { Board } from "./Board";

const icons = [
  Layers,
  ChartPie,
  Scale,
  ChevronsLeftRight,
  Parentheses,
  Grid2x2,
  Shapes,
  Box,
  FlaskConical,
  SquareDashed,
  ChartColumn,
  TrendingUp,
];
export default function Learn() {
  const { es, l } = useLanguage();
  const [skill, set] = useState<LessonID>(0);
  const [done, mark] = useState<number[]>([]);
  const [loaded, hydrate] = useState(false);
  useEffect(() => {
    const id = Number(new URLSearchParams(location.search).get("skill"));
    if (hasLesson(id)) set(id);
    mark(
      lessons.map(([id]) => id).filter((id) => read("lesson-" + id) === "1"),
    );
    hydrate(true);
  }, []);
  function select(id: number) {
    if (!hasLesson(id)) return;
    set(id);
    history.replaceState(null, "", "/learn?skill=" + id);
  }
  return (
    <div className="learning">
      <div className="learnTitle">
        <div>
          <small className="eyebrow">
            {l("Interactive lessons", "Lecciones interactivas")}
          </small>
          <h1>{l("See the math move.", "Mira las matemáticas en acción.")}</h1>
          <p>
            {l(
              "Build a model, explain your observation, then try a problem on your own.",
              "Construye un modelo, explica lo que observas y prueba un ejercicio por tu cuenta.",
            )}
          </p>
        </div>
        <div className="learnProgress">
          <b>
            {done.length} / {lessons.length}
          </b>{" "}
          {l("explored", "exploradas")}
          <progress
            aria-label={l("Lessons explored", "Lecciones exploradas")}
            value={done.length}
            max={lessons.length}
          />
        </div>
      </div>
      <div className="learnGrid">
        <aside className="card lessonMenu">
          <label htmlFor="lesson">
            {l("Choose a lesson", "Elige una lección")}
          </label>
          <select
            disabled={!loaded}
            id="lesson"
            value={skill}
            onChange={(e) => select(Number(e.target.value))}
          >
            {lessons.map(([id, name, other]) => (
              <option key={id} value={id}>
                {done.includes(id) ? "✓ " : ""}
                {es ? other : name}
              </option>
            ))}
          </select>
          <div>
            {lessons.map(([id, name, other], i) => {
              const Icon = icons[i];
              return (
                <button
                  key={id}
                  disabled={!loaded}
                  aria-pressed={skill === id}
                  onClick={() => select(id)}
                >
                  <Icon />
                  <span>{es ? other : name}</span>
                  {done.includes(id) && (
                    <Check aria-label={l("Explored", "Explorada")} />
                  )}
                </button>
              );
            })}
          </div>
        </aside>
        <section className="card lessonStage">
          {loaded ? (
            <Board
              key={skill}
              skill={skill}
              complete={() => {
                if (!done.includes(skill)) {
                  mark([...done, skill]);
                  save("lesson-" + skill, "1");
                }
              }}
            />
          ) : (
            <div className="skeleton">
              {l("Preparing the board…", "Preparando el tablero…")}
            </div>
          )}
          <small className="learnNote">
            {l(
              "Lesson checks stay on this device. Your mastery estimate changes only when you work on math problems.",
              "La actividad se guarda en este dispositivo. El dominio solo cambia al trabajar en ejercicios.",
            )}
          </small>
        </section>
      </div>
    </div>
  );
}
