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
import katex from "katex";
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
  useEffect(() => set(localStorage.room || "DEMO"), []);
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
              <Users /> {code === "DEMO" ? "Demo class" : code}
              <ChevronDown size={15} />
            </button>
            {open && (
              <form
                className="card absolute right-0 top-12 z-10 w-64"
                onSubmit={(e) => {
                  e.preventDefault();
                  localStorage.room = String(
                    new FormData(e.currentTarget).get("room"),
                  ).toUpperCase();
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
export function MathLine({ s }: { s: string }) {
  return (
    <span
      className="formula"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(s.replaceAll("−", "-"), {
          throwOnError: false,
          maxSize: 5,
          maxExpand: 100,
          strict: "ignore",
        }),
      }}
    />
  );
}
export function useApi() {
  const { code, demo } = useContext(Room),
    [busy, set] = useState(false),
    [error, warn] = useState("");
  const latest = useRef(0);
  async function run(path: string, data: object, done: (r: any) => void) {
    const version = ++latest.current;
    set(true);
    warn("");
    try {
      const res = await fetch("/api/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classCode: code, ...data }),
      });
      const r = await res.json();
      if (version !== latest.current) return;
      if (!res.ok) throw Error(r.error);
      done(r);
    } catch (e) {
      if (version === latest.current)
        warn(e instanceof Error ? e.message : "Try again.");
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
    notice: <div role="status">{busy ? "Working…" : error}</div>,
  };
}
