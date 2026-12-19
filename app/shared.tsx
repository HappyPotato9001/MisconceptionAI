"use client";
import { useState, useEffect, createContext, useContext, useRef } from "react";
import {
  ScanLine,
  ChartNoAxesColumn,
  BookOpen,
  ChevronDown,
  Layers,
  Users,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { read, save } from "../lib/device";
export { MathLine } from "./MathRenderer";
import type { Attempt, Task } from "../lib/practice";
import type { analytics } from "../lib/db";
type Responses = {
  scan: { lines: { latex: string }[] };
  diagnose: {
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
export const Room = createContext({ code: "DEMO", demo: true });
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
  useEffect(() => set(read("room") || "DEMO"), []);
  return (
    <Room.Provider value={{ code, demo }}>
      <header>
        <div className="wrap flex items-center justify-between">
          <a href="/" className="brand">
            <i>
              <Layers size={24} />
            </i>
            Misconception<span>AI</span>
          </a>
          <nav>
            {demo && <span className="demoBadge">Demo mode</span>}
            {["Workspace", "Practice", "Teacher"].map((label, i) => {
              const Icon = [ScanLine, BookOpen, ChartNoAxesColumn][i],
                href = ["/", "/practice", "/teacher"][i];
              return (
                <a
                  key={label}
                  href={href}
                  className={path === href ? "active" : ""}
                >
                  <Icon />
                  {label}
                </a>
              );
            })}
          </nav>
          <div className="relative">
            <button className="room" onClick={() => toggle(!open)}>
              <Users /> <span title={code}>Class {code}</span>
              <ChevronDown size={15} />
            </button>
            {open && (
              <form
                className="card absolute right-0 top-12 z-10 w-64"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (
                    !save(
                      "room",
                      String(
                        new FormData(e.currentTarget).get("room"),
                      ).toUpperCase(),
                    )
                  ) {
                    set(
                      String(
                        new FormData(e.currentTarget).get("room"),
                      ).toUpperCase(),
                    );
                    toggle(false);
                    return;
                  }
                  location.reload();
                }}
              >
                Class code
                <input
                  name="room"
                  required
                  pattern="[a-zA-Z0-9\-]{1,20}"
                  defaultValue={code}
                />
                <button className="primary mt-2">Switch class</button>
              </form>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">{children}</main>
    </Room.Provider>
  );
}
export function useApi() {
  const { code, demo } = useContext(Room),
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
        body: JSON.stringify({ classCode: code, ...data }),
      });
      const r = await res.json();
      if (version !== latest.current) return;
      if (!res.ok) {
        if (res.status !== 422) retry.current = () => run(path, data, done);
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
    demo,
    busy,
    run,
    warn,
    notice: (
      <div role="status">
        {busy ? (
          <div className="skeleton">
            {steps[Math.min(phase, steps.length - 1)]}
          </div>
        ) : (
          error && (
            <>
              {error}
              {retry.current && (
                <button onClick={() => retry.current?.()}>Retry</button>
              )}
            </>
          )
        )}
      </div>
    ),
  };
}
