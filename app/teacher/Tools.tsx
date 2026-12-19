"use client";
import { useEffect, useState, useRef } from "react";
import { Download, Printer, Maximize, Copy } from "lucide-react";
import { MathLine } from "../shared";
import { skills } from "../../lib/taxonomy";
import type { analytics } from "../../lib/db";
type Stats = Awaited<ReturnType<typeof analytics>>;
export function Export({ data, code }: { data: Stats; code: string }) {
  function download() {
    const rows = skills.map(([name], i) => {
      const row = data.rank.find((r) => r.skill === i);
      return '"' + name + '",' + (row?.n ?? 0) + "," + (row?.pct ?? 0);
    });
    const link = document.createElement("a");
    link.download = code + "-last-7-days.csv";
    link.href = URL.createObjectURL(
      new Blob([["Misconception,Count,Percentage", ...rows].join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <button onClick={download}>
      <Download />
      Export CSV
    </button>
  );
}
function plain(s: string) {
  return s
    .replace(/\\frac{([^{}]*)}{([^{}]*)}/g, "($1)/($2)")
    .replace(/\\(?:text|operatorname){([^}]*)}/g, "$1")
    .replaceAll("\\times", "×")
    .replaceAll("\\div", "÷")
    .replaceAll("\\square", "□")
    .replaceAll("\\quad", "    ")
    .replaceAll("\\%", "%")
    .replace(/[{}]/g, "");
}
export function Warmup({
  items,
}: {
  items: { latex: string; question: string }[];
}) {
  const [project, set] = useState(false),
    [message, notify] = useState(""),
    ref = useRef<HTMLDivElement>(null);
  const text = [
    "5-minute warm-up",
    ...items.map(
      ({ latex, question }, i) => i + 1 + ". " + plain(latex) + "\n" + question,
    ),
  ].join("\n\n");
  useEffect(() => {
    function sync() {
      if (!document.fullscreenElement) set(false);
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") set(false);
    }
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  return (
    <div ref={ref} className={"warmup " + (project ? "project" : "")}>
      <h2>5-minute warm-up</h2>
      {items.map((item) => (
        <article key={item.question}>
          <MathLine s={item.latex} />
          <p>{item.question}</p>
        </article>
      ))}
      {!!items.length && (
        <div className="actions">
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                notify("Copied");
              } catch {
                notify("Select the text below to copy.");
              }
            }}
          >
            <Copy />
            Copy
          </button>
          <button onClick={() => window.print()}>
            <Printer />
            Print
          </button>
          <button
            onClick={async () => {
              if (project) {
                set(false);
                if (document.fullscreenElement) await document.exitFullscreen();
              } else {
                set(true);
                try {
                  await ref.current?.requestFullscreen?.();
                } catch {
                  /* CSS fullscreen on unsupported devices */
                }
              }
            }}
          >
            <Maximize />
            {project ? "Exit projector" : "Projector mode"}
          </button>
          <small>{message}</small>
          {message.startsWith("Select") && (
            <textarea
              className="w-full"
              readOnly
              value={text}
              onFocus={(e) => e.currentTarget.select()}
            />
          )}
        </div>
      )}
    </div>
  );
}
