"use client";
import { useEffect, useState, useRef } from "react";
import { Download, Printer, Maximize, Copy } from "lucide-react";
import { useLanguage } from "../locale";
import { MathLine } from "../shared";
import { skills } from "../../lib/taxonomy";
import type { analytics } from "../../lib/db";
type Stats = Awaited<ReturnType<typeof analytics>>;
export function Export({ data, code }: { data: Stats; code: string }) {
  const { tr, l } = useLanguage();
  function download() {
    const rows = skills.map(([name], i) => {
      const row = data.rank.find((r) => r.skill === i);
      return '"' + tr(name) + '",' + (row?.n ?? 0) + "," + (row?.pct ?? 0);
    });
    if (data.unclassified)
      rows.push(
        '"' +
          l("Unclassified", "Sin clasificar") +
          '",' +
          data.unclassified +
          "," +
          Math.round((100 * data.unclassified) / (data.total || 1)),
      );
    const link = document.createElement("a");
    link.download = code + "-last-7-days.csv";
    link.href = URL.createObjectURL(
      new Blob(
        [
          [
            l("Misconception,Count,Percentage", "Error,Cantidad,Porcentaje"),
            ...rows,
          ].join("\r\n"),
        ],
        {
          type: "text/csv;charset=utf-8",
        },
      ),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <button onClick={download}>
      <Download />
      {l("Export CSV", "Exportar CSV")}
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
  const { l } = useLanguage();
  const [project, set] = useState(false),
    [message, notify] = useState(""),
    ref = useRef<HTMLDivElement>(null);
  const text = [
    l("5-minute warm-up", "Actividad de cinco minutos"),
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
      <h2>{l("5-minute warm-up", "Actividad de cinco minutos")}</h2>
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
            {l("Copy", "Copiar")}
          </button>
          <button onClick={() => window.print()}>
            <Printer />
            {l("Print", "Imprimir")}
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
            {project
              ? l("Exit projector", "Salir de la proyección")
              : l("Launch Projector View", "Proyectar actividad")}
          </button>
          <small role="status">
            {message &&
              l(
                message,
                message === "Copied"
                  ? "Copiado"
                  : "Selecciona el texto para copiarlo.",
              )}
          </small>
          {message.startsWith("Select") && (
            <textarea
              aria-label={l("Warm-up text", "Texto de la actividad")}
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
