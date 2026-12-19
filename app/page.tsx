"use client";
import { useState, useRef } from "react";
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
  FlaskConical,
} from "lucide-react";
import { samples, skills } from "../lib/taxonomy";
import { prepare } from "../lib/image";
import { MathLine, useApi } from "./shared";
import { Whiteboard } from "./Whiteboard";
import { Paper } from "./art";
export default function Home() {
  const { demo, run, busy, notice, warn } = useApi(),
    file = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const [drawing, draw] = useState(false),
    [image, pic] = useState(""),
    [sample, pick] = useState(-1),
    [work, set] = useState<string[]>([]),
    [drag, hover] = useState(false),
    [result, show] = useState<{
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
  async function load(f?: File, rotate = false) {
    if (!f || busy) return;
    try {
      const url = await prepare(f, rotate);
      pic(url);
      warn("");
      set(["", ""]);
      if (!demo)
        run("scan", { image: url }, (r) =>
          set(
            r.lines.length
              ? r.lines.map((l: { latex: string }) => l.latex)
              : ["", ""],
          ),
        );
    } catch {
      warn("Choose a JPG, PNG or WebP up to 10 MB.");
    }
  }
  async function capture() {
    if (matchMedia("(pointer:coarse)").matches || !navigator.mediaDevices)
      return camera.current?.click();
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: true });
      stream(true);
      video.current!.srcObject = media;
    } catch {
      warn("Camera unavailable. Allow camera access or upload a photo.");
    }
  }
  function stop() {
    (video.current!.srcObject as MediaStream)
      ?.getTracks()
      .forEach((t) => t.stop());
    stream(false);
  }
  const idx = result?.index ?? -2;
  return (
    <>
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
          Take photo
        </button>
        <button onClick={stop}>Cancel</button>
      </div>
      {!work.length ? (
        <>
          <div className="intro">
            <h1>Check your math</h1>
            <p>
              Upload or draw your work to find the first misstep and get hints
              to fix it.
            </p>
          </div>
          <div className="start">
            <section
              className={"drop " + (drag ? "drag" : "")}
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
                <button aria-pressed={!drawing} onClick={() => draw(false)}>
                  Image upload
                </button>
                <button aria-pressed={drawing} onClick={() => draw(true)}>
                  Draw / Whiteboard
                </button>
              </div>
              {drawing ? (
                <Whiteboard scan={load} />
              ) : (
                <>
                  <Paper />
                  <h2>Drop your work here</h2>
                  <p>JPG, PNG or WebP · Up to 10 MB</p>
                  <div className="actions">
                    <button
                      className="primary"
                      onClick={() => file.current?.click()}
                    >
                      <Upload />
                      Upload image
                    </button>
                    <button onClick={capture}>
                      <Camera />
                      Use camera
                    </button>
                  </div>
                  <small>
                    <LockKeyhole />
                    Your image is never saved by this app
                  </small>
                </>
              )}
            </section>
            <section className="card examples">
              <h2>Try a sample</h2>
              <p>Explore with handwritten examples.</p>
              {samples.map(([name, topic, first, ...rest], i) => (
                <button
                  className={"example tint" + i}
                  key={name}
                  onClick={() => {
                    pick(i);
                    set([first, ...rest]);
                    warn("");
                  }}
                >
                  <span className="paper">{first}</span>
                  <span>
                    {name}
                    <small>{topic}</small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </section>
          </div>
          <section className="steps">
            <h2>How it works</h2>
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
                          "Scan your work",
                          "Find the first misstep",
                          "Practice your skill",
                        ][i]
                      }
                    </b>
                    <p>
                      {
                        [
                          "Review each line before checking.",
                          "Use guided hints to fix it yourself.",
                          "Build mastery with tailored problems.",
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
              Crop out names before uploading. Images are sent to the configured
              AI provider for transcription.
            </small>
          )}{" "}
          {demo && (
            <small className="mt-8">
              <FlaskConical /> Demo mode · Type the lines for personal uploads.
            </small>
          )}
        </>
      ) : (
        <>
          <button onClick={() => location.reload()}>← Start over</button>
          <h1 className="mt-5">
            {result ? "Your step check" : "Review your work"}
          </h1>
          <div className="split mt-6">
            <section className="card">
              <h2>Original work</h2>
              {image ? (
                <>
                  <img
                    className="my-5 max-h-96 mx-auto"
                    src={image}
                    alt="Submitted math"
                  />
                  {!result && (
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
                      Rotate
                    </button>
                  )}
                </>
              ) : (
                <div className={"tint" + sample}>
                  <div className="paper large">
                    {samples[sample].slice(2).map((l) => (
                      <div key={l}>{l}</div>
                    ))}
                  </div>
                </div>
              )}
            </section>
            <section className="card">
              <h2>{result ? "Step analysis" : "Transcription"}</h2>
              {!result && (
                <p>
                  {image && demo
                    ? "Demo mode · Type your work below."
                    : "Edit any misread lines before checking."}
                </p>
              )}
              {work.map((s, i) => (
                <div
                  key={i}
                  className={
                    "line " +
                    (!result
                      ? ""
                      : idx === i
                        ? "bad"
                        : idx < 0 || idx > i
                          ? "good"
                          : "dim")
                  }
                >
                  <b>{i + 1}</b>
                  <div className="min-w-0 flex-1">
                    {!result && (
                      <input
                        aria-label={"Step " + (i + 1)}
                        value={s}
                        maxLength={200}
                        placeholder={"Step " + (i + 1)}
                        onChange={(e) =>
                          set(
                            work.map((l, j) => (i === j ? e.target.value : l)),
                          )
                        }
                      />
                    )}
                    <MathLine s={s} />
                  </div>
                  {!result && work.length > 1 ? (
                    <button
                      aria-label="Remove"
                      onClick={() => set(work.filter((_, j) => j !== i))}
                    >
                      <X />
                    </button>
                  ) : result && (idx < 0 || idx > i) ? (
                    <Check />
                  ) : idx === i ? (
                    "Check here"
                  ) : (
                    ""
                  )}
                </div>
              ))}
              {!result && (
                <div className="actions">
                  <button
                    disabled={work.length >= 20}
                    onClick={() => set([...work, ""])}
                  >
                    <Plus />
                    Add line
                  </button>
                  <button
                    className="primary"
                    disabled={busy || work.some((l) => !l.trim())}
                    onClick={() => run("diagnose", { work }, show)}
                  >
                    Check steps <ArrowRight />
                  </button>
                </div>
              )}
              {idx === -1 && (
                <p>No error detected. Can you explain each change?</p>
              )}
            </section>
          </div>
          {result && idx >= 0 && (
            <section className="card mt-5">
              <b className="text-amber-700">
                Step {idx + 1} · {skills[result.skill][0]}
              </b>
              <h2 className="my-4">{result.question}</h2>
              {result.hints.slice(0, level).map((h: string, i: number) => (
                <p key={i}>
                  {["Concept", "Structure", "Focus"][i]} · {h}
                </p>
              ))}
              {level < 3 && (
                <button className="mb-4" onClick={() => hint(level + 1)}>
                  <Lightbulb />
                  Hint {level + 1} of 3
                </button>
              )}
              {fixed ? (
                <a className="primary" href={"/practice?skill=" + result.skill}>
                  Nice fix! Start practice <ArrowRight />
                </a>
              ) : (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      "verify-step",
                      { work: work.slice(0, idx + 1), id: result.id, fix },
                      (r) => success(r.valid),
                    );
                  }}
                >
                  <input
                    required
                    maxLength={200}
                    placeholder={"Fix Step " + (idx + 1)}
                    value={fix}
                    onChange={(e) => type(e.target.value)}
                  />
                  <button disabled={busy} className="primary">
                    Check fix
                  </button>
                </form>
              )}
              {fixed === false && <p>Try again. {result.hints[2]}</p>}
            </section>
          )}
        </>
      )}
      {notice}
    </>
  );
}
