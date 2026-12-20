"use client";
import { useState, useEffect, createContext, useContext, useRef } from "react";
import {
  ScanLine,
  ChartNoAxesColumn,
  Shapes,
  BookOpen,
  ChevronDown,
  Layers,
  Users,
} from "lucide-react";
import { Language, useLanguage } from "./locale";
import { Play, Languages, Contrast, Type, ShieldCheck } from "lucide-react";
import { usePathname } from "next/navigation";
import { tourEvent } from "../lib/tourEvent";
import { read, save } from "../lib/device";
export { MathLine } from "./MathRenderer";
import type { Attempt, Task } from "../lib/practice";
import type { analytics } from "../lib/db";
import type { Report } from "../lib/evaluation";
type Responses = {
  evaluate: Report;
  scan: { lines: import("./ScanView").Extracted[] };
  diagnose: {
    match?: { similarity: number; uncertain: boolean };
    taxonomyId: string;
    passed: boolean;
    id: string;
    index: number;
    skill: number;
    question: string;
    hints: string[];
  };
  "verify-step": { valid: boolean };
  "practice/generate": Omit<Task, "start">;
  "practice/submit": Attempt;
  "teacher/analytics": Awaited<ReturnType<typeof analytics>>;
  "teacher/warmup": { items: { latex: string; question: string }[] };
};
export const Room = createContext({ code: "DEMO", demo: true, judge: false });
export function Shell({
  children,
  demo,
}: {
  children: React.ReactNode;
  demo: boolean;
}) {
  const path = usePathname(),
    [code, set] = useState("DEMO"),
    [open, toggle] = useState(false);
  const [es, spanish] = useState(false),
    [contrast, dark] = useState(false),
    [large, zoom] = useState(false),
    [judge, tour] = useState(false);
  const l = (a: string, b: string) => (es ? b : a);
  useEffect(() => {
    set(read("room") || "DEMO");
    spanish(read("lang") === "es");
    dark(read("contrast") === "1");
    zoom(read("large") === "1");
    tour(isJudge());
  }, []);
  useEffect(() => {
    document.documentElement.lang = es ? "es" : "en";
    document.documentElement.classList.toggle("contrast", contrast);
    document.documentElement.classList.toggle("largeText", large);
  }, [es, contrast, large]);
  return (
    <Language.Provider value={es}>
      <Room.Provider
        value={{ code: judge ? "DEMO" : code, demo: demo || judge, judge }}
      >
        <a className="skip" href="#content">
          {l("Skip to content", "Ir al contenido")}
        </a>
        <header>
          <div className="utilities">
            <div className="wrap">
              <button
                aria-pressed={judge}
                className="judgeSwitch"
                onClick={() => location.assign(judge ? path : "/?judge=1")}
              >
                <Play size={16} />
                {l("Judge Demo Mode", "Demo para jueces")}
              </button>
              <button
                lang={es ? "en" : "es"}
                onClick={() => {
                  spanish(!es);
                  save("lang", es ? "en" : "es");
                }}
              >
                <Languages />
                {es ? "English" : "Español"}
              </button>
              <button
                aria-pressed={contrast}
                onClick={() => {
                  dark(!contrast);
                  save("contrast", contrast ? "0" : "1");
                }}
              >
                <Contrast />
                {l("High contrast", "Alto contraste")}
              </button>
              <button
                aria-pressed={large}
                onClick={() => {
                  zoom(!large);
                  save("large", large ? "0" : "1");
                }}
              >
                <Type />
                {l("Large text", "Texto grande")}
              </button>
            </div>
          </div>
          <div className="wrap flex items-center justify-between">
            <a href="/" className="brand">
              <i>
                <Layers size={24} />
              </i>
              Misconception<span>AI</span>
            </a>
            <nav aria-label={l("Main", "Principal")}>
              {["Workspace", "Learn", "Practice", "Teacher", "Impact"].map(
                (label, i) => {
                  const Icon = [
                      ScanLine,
                      Shapes,
                      BookOpen,
                      ChartNoAxesColumn,
                      ShieldCheck,
                    ][i],
                    href = ["/", "/learn", "/practice", "/teacher", "/impact"][
                      i
                    ];
                  return (
                    <a
                      key={label}
                      href={href}
                      aria-current={path === href ? "page" : undefined}
                      className={path === href ? "active" : ""}
                    >
                      <Icon />
                      {es
                        ? [
                            "Inicio",
                            "Aprende",
                            "Práctica",
                            "Docente",
                            "Impacto",
                          ][i]
                        : label}
                    </a>
                  );
                },
              )}
            </nav>
            <div className="relative">
              <button
                className="room"
                aria-expanded={open}
                disabled={judge}
                onClick={() => toggle(!open)}
              >
                <Users />
                <span title={judge ? "DEMO" : code}>
                  {judge || (demo && code === "DEMO")
                    ? l("Demo class", "Clase demo")
                    : l("Class ", "Clase ") + code}
                </span>
                <ChevronDown />
              </button>
              {open && (
                <form
                  className="card absolute right-0 top-12 z-10 w-64"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") toggle(false);
                  }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const room = String(
                      new FormData(e.currentTarget).get("room"),
                    ).toUpperCase();
                    if (save("room", room)) location.reload();
                    else {
                      set(room);
                      toggle(false);
                    }
                  }}
                >
                  <label>
                    {l("Class code", "Código de clase")}
                    <input
                      name="room"
                      required
                      pattern="[a-zA-Z0-9\-]{1,20}"
                      defaultValue={code}
                    />
                  </label>
                  <small>
                    {l(
                      "Use a group code without names.",
                      "Usa un código de grupo sin nombres.",
                    )}
                  </small>
                  <button className="primary mt-2">
                    {l("Switch class", "Cambiar clase")}
                  </button>
                </form>
              )}
            </div>
          </div>
        </header>
        <main id="content" className="wrap">
          {children}
        </main>
      </Room.Provider>
    </Language.Provider>
  );
}
export function isJudge() {
  return (
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("judge") === "1"
  );
}
export function useApi() {
  const { es, l } = useLanguage();
  const { code, demo, judge } = useContext(Room),
    [busy, set] = useState(false),
    [error, warn] = useState("");
  const latest = useRef(0),
    retry = useRef<(() => void) | null>(null);
  const [pathName, pathSet] = useState(""),
    [phase, stage] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => stage((i) => Math.min(i + 1, 2)), 1400);
    return () => clearInterval(timer);
  }, [busy]);
  const messages: Record<string, string[]> = {
    evaluate: ["Testing sample work…", "Checking classifications…"],
    scan: ["Reading handwriting…", "Organizing lines…"],
    diagnose: [
      "Checking Step 1…",
      "Comparing steps…",
      "Isolating the misconception…",
    ],
    "verify-step": ["Checking your revision…"],
    "practice/generate": ["Preparing your next problem…"],
    "practice/submit": ["Checking your reasoning…", "Reviewing your steps…"],
    "teacher/analytics": ["Gathering class totals…", "Preparing charts…"],
    "teacher/warmup": ["Building a warm-up…"],
  };
  const steps = messages[pathName] || ["Preparing…"];
  async function run<K extends keyof Responses>(
    path: K,
    data: object,
    done: (r: Responses[K]) => void,
  ) {
    const version = ++latest.current;
    retry.current = null;
    stage(0);
    pathSet(path);
    set(true);
    warn("");
    try {
      const res = await fetch("/api/" + path, {
        method: "POST",
        signal: AbortSignal.timeout(
          path === "diagnose" ? 45000 : path === "verify-step" ? 22000 : 18000,
        ),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classCode: code,
          judge: isJudge(),
          ...(isJudge() && path.startsWith("teacher/")
            ? { event: tourEvent() }
            : {}),
          ...data,
        }),
      });
      const r = await res.json();
      if (version !== latest.current) return;
      if (!res.ok) {
        if (res.status !== 422 && res.status !== 400)
          retry.current = () => run(path, data, done);
        warn(r.error || "Please try again.");
        return;
      }
      done(r);
    } catch (e) {
      if (version === latest.current) {
        retry.current = () => run(path, data, done);
        warn(
          "We couldn’t reach the server. Check your connection and try again.",
        );
      }
    } finally {
      if (version === latest.current) set(false);
    }
  }
  return {
    code,
    judge,
    demo,
    busy,
    run,
    warn,
    notice: (
      <div role="status">
        {busy ? (
          <div className="skeleton">
            {es
              ? (
                  {
                    evaluate: "Evaluando casos…",
                    scan: "Leyendo la escritura…",
                    diagnose: [
                      "Verificando los pasos…",
                      "Comparando los pasos…",
                      "Clasificando el error…",
                    ][phase],
                    "verify-step": "Comprobando tu cambio…",
                    "practice/generate": "Preparando el ejercicio…",
                    "practice/submit": "Revisando tu trabajo…",
                    "teacher/analytics": "Preparando gráficos…",
                    "teacher/warmup": "Preparando la actividad…",
                  } as Record<string, string>
                )[pathName]
              : steps[Math.min(phase, steps.length - 1)]}
          </div>
        ) : (
          error && (
            <>
              {es
                ? error.startsWith("Enter one")
                  ? "Escribe un número o cálculo válido. Revisa los paréntesis y denominadores."
                  : error.startsWith("Demo supports")
                    ? `La demo admite aritmética y ecuaciones lineales con una variable. Revisa la línea ${error.match(/\d+/)?.[0] ?? ""}.`
                    : "No se pudo procesar la solicitud. Inténtalo de nuevo."
                : error}
              {retry.current && (
                <button onClick={() => retry.current?.()}>
                  {l("Retry", "Reintentar")}
                </button>
              )}
            </>
          )
        )}
      </div>
    ),
  };
}
