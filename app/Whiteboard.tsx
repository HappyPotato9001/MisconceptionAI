"use client";
import { useRef, useState, type PointerEvent } from "react";
import { Undo2, ScanLine } from "lucide-react";
type Point = [number, number];
export function Whiteboard({ scan }: { scan: (file: File) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    strokes = useRef<Point[][]>([]),
    [count, set] = useState(0);
  function redraw() {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.clearRect(0, 0, 1200, 720);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#142854";
    ctx.lineWidth = 5;
    for (const stroke of strokes.current) {
      ctx.beginPath();
      ctx.moveTo(...stroke[0]);
      ctx.lineTo(stroke[0][0] + 0.1, stroke[0][1]);
      for (const pt of stroke) ctx.lineTo(...pt);
      ctx.stroke();
    }
    set(strokes.current.length);
  }
  function draw(e: PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget;
    if (!e.isPrimary) return;
    if (e.type === "pointerdown") {
      c.setPointerCapture(e.pointerId);
      strokes.current.push([]);
    }
    if (!c.hasPointerCapture(e.pointerId)) return;
    const box = c.getBoundingClientRect();
    strokes.current
      .at(-1)
      ?.push([
        ((e.clientX - box.left) * 1200) / box.width,
        ((e.clientY - box.top) * 720) / box.height,
      ]);
    redraw();
  }
  return (
    <div className="board">
      <canvas
        width={1200}
        height={720}
        ref={canvas}
        aria-label="Write math here"
        onPointerDown={draw}
        onPointerMove={draw}
      />
      <div className="actions">
        <button
          disabled={!count}
          onClick={() => {
            strokes.current.pop();
            redraw();
          }}
        >
          <Undo2 />
          Undo
        </button>
        <button
          disabled={!count}
          onClick={() => {
            strokes.current = [];
            redraw();
          }}
        >
          Clear
        </button>
        <button
          disabled={!count}
          className="primary"
          onClick={() =>
            canvas.current!.toBlob(
              (blob) =>
                blob &&
                scan(new File([blob], "work.png", { type: "image/png" })),
            )
          }
        >
          Scan work <ScanLine />
        </button>
      </div>
    </div>
  );
}
