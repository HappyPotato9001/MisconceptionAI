"use client";
import { useLanguage } from "./locale";
import { tourEvent } from "../lib/tourEvent";
import { read, save } from "../lib/device";
import { update } from "../lib/bkt";
import { Tour, Explain } from "./Tour";
import { useState, useRef, useEffect } from "react";
import {
  Upload,
  Camera,
  ArrowRight,
  LockKeyhole,
  Lightbulb,
  Plus,
  Check,
  ChevronRight,
  RotateCw,
  ScanLine,
  ListChecks,
  Target,
  X,
  PlayCircle,
  Shapes,
  GitCompare,
  ClipboardCheck,
  FlaskConical,
} from "lucide-react";
import { samples, skills } from "../lib/taxonomy";
import { prepare } from "../lib/image";
import { MathLine, useApi } from "./shared";
import { Whiteboard } from "./Whiteboard";
import { BoardHelp } from "./learn/Board";
import Notebook from "./Notebook";
import { ScanView, type Extracted } from "./ScanView";
import { readImage } from "../lib/ink/read";
import { Paper } from "./art";
export default function Home() {
  const { es, l, tr } = useLanguage();
  const { demo, judge, run, busy: requesting, notice, warn } = useApi(),
    file = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const [mode, switchMode] = useState<"type" | "draw" | "upload" | null>(null);
  const active = mode ?? (demo ? "type" : "upload");
  const [image, pic] = useState(""),
    [sample, pick] = useState(-1),
    [work, set] = useState<string[]>([]),
    [drag, hover] = useState(false),
    [result, show] = useState<{
      match?: { similarity: number; uncertain: boolean };
      taxonomyId: string;
      passed: boolean;
      id: string;
      index: number;
      skill: number;
      question: string;
      hints: string[];
    }>(),
    [level, hint] = useState(0),
    [fixed, success] = useState<boolean>(),
    [fix, type] = useState(""),
    [live, stream] = useState(false);
  const [scan, extracted] = useState<Extracted[]>([]),
    [change, score] = useState<{ prior: number; after: number; ok: boolean }>();
  const [reading, processing] = useState(false),
    [focus, highlight] = useState(0);
  const busy = reading || requesting;
  const cameraFeed = useRef<MediaStream | null>(null);
  const firstLoad = useRef(false);
  useEffect(() => {
    if (judge && !firstLoad.current) {
      firstLoad.current = true;
      tourEvent(-1);
      void chooseSample(0);
    }
  }, [judge]);
  useEffect(
    () => () => cameraFeed.current?.getTracks().forEach((t) => t.stop()),
    [],
  );
  function applyLines(src: string, lines: Extracted[], index = -1) {
    extracted(lines);
    highlight(0);
    pic(src);
    pick(index);
    set(
      lines.length
        ? lines.map((r) => r.latex)
        : index >= 0
          ? samples[index].slice(2)
          : ["", ""],
    );
    warn("");
    window.scrollTo(0, 0);
  }
  async function chooseSample(i: number) {
    if (busy) return;
    stop();
    processing(true);
    const src = "/ink-" + i + ".png";
    try {
      const lines = await readImage(src);
      applyLines(src, lines, i);
    } catch {
      applyLines("", [], i);
    } finally {
      processing(false);
    }
  }
  const practice = result?.match?.uncertain
    ? "/learn"
    : "/practice?skill=" +
      (result?.skill ?? 0) +
      (judge ? "&judge=1" + (change ? "&prior=" + change.after : "") : "");
  async function load(f?: File, rotate = false) {
    if (!f || busy) return;
    processing(true);
    stop();
    try {
      const url = await prepare(f, rotate);
      if (demo) {
        applyLines(url, await readImage(url).catch(() => []));
      } else {
        applyLines(url, []);
        await run("scan", { image: url }, (r) => applyLines(url, r.lines));
      }
    } catch {
      warn(
        l(
          "Choose a JPG, PNG or WebP up to 10 MB.",
          "Elige un JPG, PNG o WebP de hasta 10 MB.",
        ),
      );
    } finally {
      processing(false);
    }
  }
  async function capture() {
    if (matchMedia("(pointer:coarse)").matches || !navigator.mediaDevices)
      return camera.current?.click();
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: true });
      if (!video.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      cameraFeed.current = media;
      stream(true);
      video.current!.srcObject = media;
    } catch {
      warn("Camera unavailable. Allow camera access or upload a photo.");
    }
  }
  function stop() {
    cameraFeed.current?.getTracks().forEach((t) => t.stop());
    cameraFeed.current = null;
    if (video.current) video.current.srcObject = null;
    stream(false);
  }
  const idx = result?.index ?? -2;
  const needsReview =
    !work.length || work.some((s) => !s.trim() || s.includes("?"));

  function resume() {
    if (fixed) set(work.map((line, i) => (i === idx ? fix : line)));
    show(undefined);
    score(undefined);
    hint(0);
    type("");
    success(undefined);
    warn("");
    requestAnimationFrame(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>(".line input");
      inputs[
        Math.min(inputs.length - 1, Math.max(0, idx + (fixed ? 1 : 0)))
      ]?.focus();
    });
  }
  function pasteSteps(
    event: React.ClipboardEvent<HTMLInputElement>,
    i: number,
  ) {
    const text = event.clipboardData.getData("text");
    if (!/[\r\n]/.test(text)) return;
    event.preventDefault();
    const lines = text
      .split(/\r\n?|\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!lines.length) return;
    let end = i + 1;
    while (end < work.length && end < i + lines.length && !work[end].trim())
      end++;
    const updated = [...work.slice(0, i), ...lines, ...work.slice(end)];
    if (updated.length > 20 || lines.some((s) => s.length > 200)) {
      warn(
        l(
          "Paste up to 20 lines, with at most 200 characters per line.",
          "Pega hasta 20 líneas de 200 caracteres como máximo.",
        ),
      );
      return;
    }
    warn("");
    set(updated);
    if (lines.length !== end - i) extracted([]);
  }
  return (
    <>
      {judge && (
        <Tour step={result ? 2 : 1}>
          {result ? (
            <a className="primary" href={practice}>
              {result.match?.uncertain
                ? l("Choose a lesson", "Elige una lección")
                : l("Try practice", "Practicar")}{" "}
              <ArrowRight />
            </a>
          ) : (
            <button
              className="primary"
              disabled={busy || needsReview}
              onClick={() =>
                run("diagnose", { work }, (r) => {
                  if (judge)
                    tourEvent(r.index < 0 || r.match?.uncertain ? -1 : r.skill);
                  show(r);
                })
              }
            >
              {l("Check sample", "Revisar muestra")} <ArrowRight />
            </button>
          )}
        </Tour>
      )}
      <input
        hidden
        type="file"
        accept="image/jpeg,image/webp,image/png"
        ref={file}
        onChange={(e) => load(e.target.files?.[0])}
      />
      <input
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        ref={camera}
        onChange={(e) => load(e.target.files?.[0])}
      />
      <div hidden={!live}>
        <video muted autoPlay playsInline ref={video} />
        <button
          onClick={() => {
            const v = video.current!,
              c = document.createElement("canvas");
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            c.getContext("2d")!.drawImage(v, 0, 0);
            c.toBlob(
              (b) => b && load(new File([b], "photo.jpg", { type: b.type })),
              "image/jpeg",
            );
            stop();
          }}
        >
          {l("Take photo", "Tomar foto")}
        </button>
        <button onClick={stop}>{l("Cancel", "Cancelar")}</button>
      </div>
      {reading && (
        <div className="skeleton scanLoading" role="status">
          {demo || sample >= 0
            ? l(
                "Looking for lines on this device…",
                "Buscando líneas en este dispositivo…",
              )
            : l("Preparing image…", "Preparando imagen…")}
        </div>
      )}
      {!work.length ? (
        <>
          <div className="welcome">
            <div>
              <small className="eyebrow">
                {l("Math workspace", "Espacio de matemáticas")}
              </small>
              <h1>
                {l("Find the first misstep.", "Encuentra el primer error.")}
              </h1>
              <p>
                {l(
                  "See where your reasoning changed. Get a question to help you fix it.",
                  "Encuentra el primer error y recibe una pregunta para corregirlo.",
                )}
              </p>
            </div>
            <div className="quickstart">
              <a className="homeLearn" href="/learn">
                <Shapes size={18} />
                {l("Interactive lessons", "Lecciones interactivas")}
              </a>
              <a className="primary" href="/?judge=1">
                <PlayCircle size={19} />
                {l("Take the 60-second tour", "Recorrido de 60 segundos")}{" "}
                <ArrowRight />
              </a>
            </div>
          </div>
          <div className="start" inert={reading || live}>
            <section
              className={"drop mode-" + active + (drag ? " drag" : "")}
              onDragOver={(e) => {
                e.preventDefault();
                hover(true);
              }}
              onDragLeave={() => hover(false)}
              onDrop={(e) => {
                e.preventDefault();
                hover(false);
                load(e.dataTransfer.files[0]);
              }}
            >
              <div className="tabs">
                <button
                  aria-pressed={active === "type"}
                  onClick={() => switchMode("type")}
                >
                  {l("Type steps", "Escribir")}
                </button>
                <button
                  aria-pressed={active === "upload"}
                  onClick={() => switchMode("upload")}
                >
                  {l("Image upload", "Subir imagen")}
                </button>
                <button
                  aria-pressed={active === "draw"}
                  onClick={() => switchMode("draw")}
                >
                  {l("Draw / Whiteboard", "Pizarra")}
                </button>
              </div>
              <Notebook
                hidden={active !== "type"}
                submit={(lines) => {
                  set(lines);
                  pick(-1);
                  run("diagnose", { work: lines }, show);
                  window.scrollTo(0, 0);
                }}
              />
              {active !== "type" && demo && (
                <small className="referenceHint">
                  {l(
                    "On-device scan · Leave space between symbols and rows. Use digits, x, +, −, =, /, *, and parentheses on plain paper.",
                    "Lectura local · Separa símbolos y líneas. Usa dígitos, x, +, −, =, /, *, y paréntesis en papel liso.",
                  )}
                </small>
              )}
              {active === "type" ? null : active === "draw" ? (
                <Whiteboard scan={load} />
              ) : (
                <>
                  <Paper />
                  <h2>
                    {l("Drop your work here", "Arrastra tu trabajo aquí")}
                  </h2>
                  <p>
                    {l(
                      "JPG, PNG or WebP \u00b7 Up to 10 MB",
                      "JPG, PNG o WebP · Hasta 10 MB",
                    )}
                  </p>
                  <div className="actions">
                    <button
                      className="primary"
                      onClick={() => file.current?.click()}
                    >
                      <Upload />
                      {l("Upload image", "Subir imagen")}
                    </button>
                    <button onClick={capture}>
                      <Camera />
                      {l("Use camera", "Usar cámara")}
                    </button>
                  </div>
                  <small>
                    <LockKeyhole />
                    {l(
                      "Your image is never saved by this app",
                      "La aplicación no guarda tu imagen",
                    )}
                  </small>
                </>
              )}
            </section>
            <section className="card examples">
              <h2>{l("Try a sample", "Prueba un ejemplo")}</h2>
              <p>
                {l(
                  "Run the reader on a synthetic image.",
                  "Prueba el lector con una imagen sintética.",
                )}
              </p>
              {samples.map(([name, topic, first], i) => (
                <button
                  className={"example tint" + i}
                  key={
                    es
                      ? [
                          "Distribución",
                          "Suma de fracciones",
                          "Signos negativos",
                        ][i]
                      : name
                  }
                  onClick={() => chooseSample(i)}
                  disabled={busy}
                >
                  <span className="paper">{first}</span>
                  <span>
                    {es
                      ? [
                          "Distribución",
                          "Suma de fracciones",
                          "Signos negativos",
                        ][i]
                      : name}
                    <small>
                      {es ? ["Álgebra", "Fracciones", "Enteros"][i] : topic}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </section>
          </div>
          <div className="labLinks">
            {(
              [
                [
                  "/compare",
                  l("Compare two students", "Compara dos estudiantes"),
                  l(
                    "Same answer, different mistakes",
                    "Misma respuesta, errores distintos",
                  ),
                  GitCompare,
                ],
                [
                  "/review",
                  l("Review like a teacher", "Revisa como docente"),
                  l(
                    "Make your call before the AI",
                    "Decide antes de ver la IA",
                  ),
                  ClipboardCheck,
                ],
                [
                  "/impact#evidence",
                  l("Test the AI", "Evaluar la IA"),
                  l("Inspect 30 sample cases", "Explora 30 casos de prueba"),
                  FlaskConical,
                ],
              ] as const
            ).map(([href, title, detail, Icon]) => (
              <a key={href} href={href}>
                <Icon size={21} />
                <span>
                  <b>{title}</b>
                  <small>{detail}</small>
                </span>
                <ChevronRight size={17} />
              </a>
            ))}
          </div>
          <section className="steps">
            <h2>{l("How it works", "Cómo funciona")}</h2>
            <div>
              {[ScanLine, ListChecks, Target].map((I, i) => (
                <article className={"tint" + i} key={i}>
                  <i>
                    <I />
                  </i>
                  <div>
                    <b>
                      {
                        [
                          l("Enter your work", "Escribe tus pasos"),
                          l(
                            "Find the first misstep",
                            "Encuentra el primer error",
                          ),
                          l("Practice your skill", "Practica"),
                        ][i]
                      }
                    </b>
                    <p>
                      {
                        [
                          l(
                            "Review each line before checking.",
                            "Revisa cada línea antes de continuar.",
                          ),
                          l(
                            "Use guided hints to fix it yourself.",
                            "Usa pistas para corregirlo.",
                          ),
                          l(
                            "Build mastery with tailored problems.",
                            "Mejora con ejercicios personalizados.",
                          ),
                        ][i]
                      }
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
          {!demo && (
            <small>
              {l(
                "Crop out names before uploading. Images are sent to the configured AI provider for transcription.",
                "Recorta los nombres antes de subir la imagen. El proveedor de IA recibe la imagen para transcribirla.",
              )}
            </small>
          )}{" "}
        </>
      ) : (
        <>
          {!judge && (
            <button onClick={() => location.assign("/")}>
              {l("\u2190 Start over", "← Reiniciar")}
            </button>
          )}
          {judge && !result && (
            <div
              className="switchSample"
              aria-label={l("Sample problem", "Ejemplo")}
            >
              {samples.map(([name], i) => (
                <button
                  disabled={busy}
                  key={name}
                  aria-pressed={sample === i}
                  onClick={() => chooseSample(i)}
                >
                  {es ? ["Distribución", "Fracciones", "Signos"][i] : name}
                </button>
              ))}
            </div>
          )}
          <h1 className="mt-5">
            {result
              ? l("Your step check", "Revisión de pasos")
              : l("Review your work", "Revisa tu trabajo")}
          </h1>
          <div className="split mt-6">
            <section className="card">
              <h2>
                {sample < 0 && !image
                  ? l("Notebook", "Cuaderno")
                  : l("Original work", "Trabajo original")}
              </h2>
              {image ? (
                <>
                  <ScanView
                    src={image}
                    lines={scan}
                    current={focus}
                    error={idx}
                    editing={!result}
                    fixed={!!fixed}
                    local={demo || sample >= 0}
                    sample={sample >= 0}
                  />
                  {!result && sample < 0 && (
                    <button
                      disabled={busy}
                      onClick={async () =>
                        load(
                          new File(
                            [await (await fetch(image)).blob()],
                            "turn.jpg",
                            { type: "image/jpeg" },
                          ),
                          true,
                        )
                      }
                    >
                      <RotateCw />
                      {l("Rotate", "Girar")}
                    </button>
                  )}
                </>
              ) : (
                <div className={"tint" + sample}>
                  {sample >= 0 && (
                    <p>
                      {l(
                        "Reader unavailable. Using a prepared sample.",
                        "Lector no disponible. Se usa la muestra preparada.",
                      )}
                    </p>
                  )}
                  <div className="paper large">
                    {(samples[sample]?.slice(2) ?? work).map((l, i) => (
                      <div key={i}>{l}</div>
                    ))}
                  </div>
                </div>
              )}
            </section>
            <section className="card">
              <h2>
                {result
                  ? l("Step analysis", "Análisis de pasos")
                  : l("Transcription", "Transcripción")}
              </h2>
              {!result && (
                <p>
                  {image && !scan.length && sample < 0
                    ? l(
                        "No clear rows found. Type your work below.",
                        "No se detectaron filas claras. Escribe los pasos.",
                      )
                    : l(
                        "Edit any misread lines before checking.",
                        "Corrige la transcripción antes de continuar.",
                      )}
                </p>
              )}
              {!result && !judge && (
                <small className="my-3">
                  {l(
                    "Paste several lines at once or press Enter for a new step.",
                    "Pega varias líneas o pulsa Intro para añadir un paso.",
                  )}{" "}
                  {demo &&
                    l(
                      "Use one variable throughout. Arithmetic steps can start with =.",
                      "Usa una sola variable. Los pasos aritméticos pueden empezar con =.",
                    )}
                </small>
              )}
              {work.map((s, i) => (
                <div
                  key={i}
                  className={
                    "line " +
                    (!result
                      ? ""
                      : idx === i
                        ? fixed
                          ? "good"
                          : "bad"
                        : idx < 0 || idx > i
                          ? "good"
                          : "dim")
                  }
                >
                  <b>{i + 1}</b>
                  <div className="min-w-0 flex-1">
                    {!result && (
                      <input
                        aria-label={l("Step ", "Paso ") + (i + 1)}
                        value={s}
                        disabled={busy}
                        onFocus={() => highlight(i)}
                        onPaste={(event) => pasteSteps(event, i)}
                        onKeyDown={(event) => {
                          if (
                            event.key !== "Enter" ||
                            event.nativeEvent.isComposing
                          )
                            return;
                          event.preventDefault();
                          if (!work[i].trim()) return;
                          if (i === work.length - 1 && work.length < 20)
                            set([...work, ""]);
                          requestAnimationFrame(() =>
                            document
                              .querySelectorAll<HTMLInputElement>(".line input")
                              [i + 1]?.focus(),
                          );
                        }}
                        maxLength={200}
                        placeholder={l("Step ", "Paso ") + (i + 1)}
                        onChange={(e) =>
                          set(
                            work.map((l, j) => (i === j ? e.target.value : l)),
                          )
                        }
                      />
                    )}
                    <MathLine s={fixed && idx === i ? fix : s} />
                    {!result &&
                      (s.includes("?") ||
                        (scan[i]?.latex === s &&
                          !!scan[i].unclear?.length)) && (
                        <small className="unclear">
                          {s.includes("?")
                            ? l(
                                "Replace each ? before checking.",
                                "Sustituye cada ? antes de revisar.",
                              )
                            : l(
                                "Double-check these symbols.",
                                "Verifica estos símbolos.",
                              ) +
                              " " +
                              scan[i].unclear?.map((n) => s[n]).join(" · ")}
                        </small>
                      )}
                  </div>
                  {!result && work.length > 1 ? (
                    <button
                      disabled={busy}
                      aria-label={l("Remove step ", "Eliminar paso ") + (i + 1)}
                      onClick={() => {
                        set(work.filter((_, j) => j !== i));
                        extracted(scan.filter((_, j) => j !== i));
                        highlight(Math.max(0, i - 1));
                      }}
                    >
                      <X />
                    </button>
                  ) : fixed && idx === i ? (
                    <strong>{l("Corrected", "Corregido")}</strong>
                  ) : result && (idx < 0 || idx > i) ? (
                    <Check />
                  ) : idx === i ? (
                    l("Check here", "Revisa aquí")
                  ) : (
                    ""
                  )}
                </div>
              ))}
              {!result && (
                <div className="actions">
                  <button
                    disabled={busy || work.length >= 20}
                    onClick={() => set([...work, ""])}
                  >
                    <Plus />
                    {l("Add line", "Añadir línea")}
                  </button>
                  <button
                    className="primary"
                    disabled={busy || needsReview}
                    onClick={() =>
                      run("diagnose", { work }, (r) => {
                        if (judge)
                          tourEvent(
                            r.index < 0 || r.match?.uncertain ? -1 : r.skill,
                          );
                        show(r);
                      })
                    }
                  >
                    {l("Check steps", "Revisar pasos")} <ArrowRight />
                  </button>
                </div>
              )}
              {result && !judge && (
                <button disabled={busy} onClick={resume}>
                  {fixed
                    ? l(
                        "Continue with my correction",
                        "Continuar con mi corrección",
                      )
                    : l("Edit transcription", "Editar transcripción")}
                </button>
              )}
              {idx === -1 && (
                <p>
                  {work.length === 1 && !work[0].includes("=")
                    ? l(
                        "Add another line to check your first change.",
                        "Añade otra línea para comprobar el primer cambio.",
                      )
                    : l(
                        "No error detected. Can you explain each change?",
                        "No se detectaron errores. ¿Puedes explicar cada cambio?",
                      )}
                </p>
              )}
            </section>
          </div>
          {result && idx >= 0 && (
            <section className="card mt-5">
              {fixed ? (
                <div role="status" className="good rounded-xl p-4 mb-4">
                  <strong>
                    {l("You corrected step ", "Corregiste el paso ")}
                    {idx + 1}
                  </strong>
                  <div className="actions my-2 flex-wrap">
                    <MathLine s={work[idx]} />
                    <ArrowRight />
                    <MathLine s={fix} />
                  </div>
                  <p>
                    {l(
                      "What changed in your reasoning?",
                      "¿Qué cambió en tu razonamiento?",
                    )}{" "}
                    {idx + 1 < work.length &&
                      l(
                        "Later steps still need checking.",
                        "Aún quedan pasos por revisar.",
                      )}
                  </p>
                </div>
              ) : (
                <>
                  <b className="text-amber-700">
                    {l("Step", "Paso")} {idx + 1} ·{" "}
                    {result.match?.uncertain
                      ? l("Review the change", "Revisa el cambio")
                      : tr(skills[result.skill][0])}
                  </b>
                  {result.match?.uncertain && (
                    <p>
                      {l(
                        "I found a change in the math, but I’m unsure why it happened. Let’s check it together.",
                        "Detecté un cambio, pero no sé por qué ocurrió. Revisémoslo.",
                      )}
                    </p>
                  )}
                  <h2 className="my-4">{tr(result.question)}</h2>
                  {!result.match?.uncertain && (
                    <BoardHelp skill={result.skill} target=".revision input" />
                  )}
                  {result.hints.slice(0, level).map((h: string, i: number) => (
                    <p key={i}>
                      {
                        [
                          l("Concept", "Concepto"),
                          l("Structure", "Estructura"),
                          l("Focus", "Enfoque"),
                        ][i]
                      }{" "}
                      · {tr(h)}
                    </p>
                  ))}
                  {level < 3 && (
                    <button className="mb-4" onClick={() => hint(level + 1)}>
                      <Lightbulb />
                      {l("Hint", "Pista")} {level + 1} {l("of", "de")} 3
                    </button>
                  )}
                </>
              )}
              {fixed ? (
                <a className="primary" href={practice}>
                  {result.match?.uncertain
                    ? l("Nice fix! Choose a lesson", "¡Bien! Elige una lección")
                    : l("Nice fix! Start practice", "¡Bien! Practicar")}{" "}
                  <ArrowRight />
                </a>
              ) : (
                <form
                  className="flex gap-2 revision"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      "verify-step",
                      { work: work.slice(0, idx + 1), id: result.id, fix },
                      (r) => {
                        success(r.valid);
                        if (judge && r.valid && !result.match?.uncertain)
                          tourEvent(result.skill, true);
                        if (!change && !result.match?.uncertain) {
                          const start = Number(
                            read("mastery" + result.skill) ?? 0.2,
                          );
                          const prior =
                              judge || !(start >= 0 && start <= 1)
                                ? 0.2
                                : start,
                            after = update(prior, r.valid);
                          score({ prior, after, ok: r.valid });
                          if (!judge)
                            save("mastery" + result.skill, String(after));
                        }
                      },
                    );
                  }}
                >
                  <input
                    required
                    maxLength={200}
                    aria-label={l("Fix Step ", "Corregir paso ") + (idx + 1)}
                    placeholder={l("Fix Step ", "Corregir paso ") + (idx + 1)}
                    value={fix}
                    disabled={busy}
                    onChange={(e) => {
                      type(e.target.value);
                      success(undefined);
                    }}
                  />
                  <button disabled={busy} className="primary">
                    {l("Check fix", "Verificar")}
                  </button>
                </form>
              )}
              <Explain
                match={result.match}
                index={idx}
                demo={demo}
                sample={sample}
                work={work}
                scan={scan}
                skill={result.skill}
                judge={judge}
                taxonomyId={result.taxonomyId}
                passed={result.passed}
                change={change}
              />
              {judge && !fixed && (
                <a className="primary mt-4" href={practice}>
                  {result.match?.uncertain
                    ? l("Choose a lesson", "Elige una lección")
                    : l("Continue to practice", "Continuar a la práctica")}{" "}
                  <ArrowRight />
                </a>
              )}
              {fixed === false && (
                <p>
                  {l("Try again.", "Inténtalo de nuevo.")} {tr(result.hints[2])}
                </p>
              )}
            </section>
          )}
        </>
      )}
      {notice}
    </>
  );
}
