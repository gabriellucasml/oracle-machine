import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";

const NEEDED = 12;

function browserEntropy(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function RitualField({
  onCut,
  busy,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
}) {
  const [samples, setSamples] = useState<RitualSample[]>([]);
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([]);
  const drawing = useRef(false);
  const last = useRef(0);
  const salt = useRef(browserEntropy());
  const field = useRef<HTMLDivElement>(null);

  function push(sample: RitualSample, point?: { x: number; y: number }) {
    setSamples((current) => (current.length >= 800 ? current : [...current, sample]));
    if (point) setTrail((current) => [...current.slice(-80), point]);
  }

  function pointOf(event: ReactPointerEvent<HTMLDivElement>) {
    const rect = field.current?.getBoundingClientRect();
    if (!rect) return { x: event.clientX, y: event.clientY };
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    drawing.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointOf(event);
    push({ type: "press", t: performance.now(), x: point.x, y: point.y }, point);
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drawing.current) return;
    const now = performance.now();
    if (now - last.current < 18) return;
    last.current = now;
    const point = pointOf(event);
    push({ type: "move", t: now, x: point.x, y: point.y }, point);
  }

  function up() {
    drawing.current = false;
  }

  const ready = samples.length >= NEEDED;
  const progress = Math.min(samples.length / NEEDED, 1);
  const dash = 2 * Math.PI * 46;
  const path = trail.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");

  return (
    <section className="ritual">
      <div className="ritual-copy">
        <p className="eyebrow">The mix</p>
        <h2>Shuffle</h2>
        <p>
          Draw through the circle, or tap it. The timing of the gesture is hashed with atmospheric noise, when it can be reached, and with entropy from this machine.
        </p>
        <p className="quiet">{samples.length} gesture samples. {ready ? "You can cut." : `${NEEDED - samples.length} more, then cut.`}</p>
      </div>
      <div
        className="field"
        ref={field}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(event) => {
          if (event.key !== " " && event.key !== "Enter") return;
          event.preventDefault();
          push({ type: "press", t: performance.now() });
        }}
        tabIndex={0}
        role="application"
        aria-label="Shuffle field. Draw, tap, or press space."
      >
        <svg className="ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" />
          <circle
            cx="50"
            cy="50"
            r="46"
            className="progress"
            style={{ strokeDasharray: `${dash}`, strokeDashoffset: `${dash * (1 - progress)}` }}
          />
        </svg>
        <svg className="trail" aria-hidden="true">
          <path d={path} />
        </svg>
      </div>
      <button
        className="primary"
        type="button"
        disabled={!ready || busy}
        onClick={() => onCut([...samples, { type: "cut", t: performance.now() }], salt.current)}
      >
        {busy ? "Casting" : "Cut"}
      </button>
    </section>
  );
}
