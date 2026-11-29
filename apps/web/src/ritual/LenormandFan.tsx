import { useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { CardBack } from "./CardBack";
import { bodyAt, springToward, usePhysics, type Target, type Vec } from "./physics";
import { RitualShell } from "./RitualShell";
import { useGestureRecorder } from "./useGestureRecorder";

const FAN = 36;

type Phase = "sweep" | "pick";

export function LenormandFan({
  onCut,
  busy,
  pickCount,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
  pickCount: number;
}) {
  const field = useRef<HTMLDivElement>(null);
  const recorder = useGestureRecorder(field);
  const [phase, setPhase] = useState<Phase>("sweep");
  const [opened, setOpened] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [trail, setTrail] = useState<Vec[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [placed, setPlaced] = useState(0);
  const [seed, setSeed] = useState(0);
  const sweepStart = useRef<{ x: number; t: number } | null>(null);
  const openedRef = useRef(0);
  const pickedRef = useRef<number[]>([]);
  const hoverRef = useRef<number | null>(null);
  const seedKey = useRef("");
  const physics = usePhysics(FAN);

  openedRef.current = opened;
  pickedRef.current = picked;
  hoverRef.current = hover;

  physics.tickRef.current = (bodies, dt) => {
    const el = field.current;
    if (!el) return;
    const targets = fanTargets(el.clientWidth, el.clientHeight, openedRef.current, hoverRef.current, pickedRef.current);
    bodies.forEach((body, index) => {
      const target = targets[index];
      if (!target) return;
      springToward(body, target, 64, 13, dt);
    });
  };

  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (box.w === 0) return;
    const key = String(seed);
    if (seedKey.current === key) return;
    seedKey.current = key;
    const targets = fanTargets(box.w, box.h, 0, null, []);
    physics.bodiesRef.current.forEach((body, index) => {
      const target = targets[index];
      if (!target) return;
      Object.assign(body, bodyAt(target.x, target.y, target.angle ?? 0));
    });
    setPlaced((value) => value + 1);
  }, [seed, box.w, box.h, physics.bodiesRef]);

  function reset() {
    recorder.clear();
    setOpened(0);
    setPicked([]);
    setHover(null);
    setTrail([]);
    setPhase("sweep");
    sweepStart.current = null;
    setSeed((value) => value + 1);
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "sweep") return;
    if (event.target instanceof Element && event.target.closest("button")) return;
    const result = recorder.beginStroke(event, "sweep");
    if (!result?.point) return;
    sweepStart.current = { x: result.point.x, t: result.t };
    setTrail([result.point]);
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "sweep") return;
    const result = recorder.moveStroke(event, "sweep");
    if (!result?.point || !sweepStart.current) return;
    const point = result.point;
    setTrail((current) => [...current.slice(-80), point]);
    const width = field.current?.clientWidth ?? 1;
    const travel = Math.max(0, result.point.x - sweepStart.current.x);
    const next = physics.reduced ? FAN : Math.min(FAN, Math.floor((travel / Math.max(width * 0.55, 1)) * FAN) + 1);
    setOpened(next);
    if (next >= FAN) {
      setPhase("pick");
      setTrail([]);
      recorder.endStroke();
    }
  }

  function up() {
    if (phase === "sweep" && opened >= FAN * 0.85) {
      setOpened(FAN);
      setPhase("pick");
      setTrail([]);
    }
    recorder.endStroke();
    sweepStart.current = null;
  }

  function tapCard(index: number) {
    if (phase !== "pick" || busy || picked.includes(index)) return;
    recorder.record("tap", undefined, true);
    recorder.push({ type: "tap", t: performance.now(), x: index, y: picked.length });
    const next = [...picked, index];
    setPicked(next);
    setHover(null);
    if (next.length >= pickCount) {
      const { samples, clientEntropy } = recorder.snapshot("cut");
      onCut(samples, clientEntropy);
    }
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.target instanceof Element && event.target.closest("button")) return;
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (phase === "sweep") {
      recorder.record("sweep", undefined, true);
      setOpened(FAN);
      setPhase("pick");
      setTrail([]);
    } else {
      const remaining = Array.from({ length: FAN }, (_, index) => index).filter((index) => !picked.includes(index));
      const nextIndex = remaining[0];
      if (nextIndex !== undefined) tapCard(nextIndex);
    }
  }

  const left = pickCount - picked.length;
  const step = phase === "sweep" ? "1 · Sweep" : left > 0 ? `2 · Choose · ${left} left` : "2 · Choose";
  const status = phase === "sweep"
    ? "Sweep across the stack. The fan opens with your hand."
    : "Tap the cards that call you.";
  const targets = fanTargets(box.w, box.h, opened, phase === "pick" ? hover : null, picked);
  const path = trail.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");

  function pose(index: number): Target {
    const body = physics.bodiesRef.current[index];
    if (!physics.reduced && body && placed > 0) return body;
    return targets[index] ?? { x: box.w / 2, y: box.h / 2, angle: 0 };
  }

  return (
    <RitualShell
      title="Fan and pick"
      body="Sweep across the stack until the fan is open, then tap the cards that call you. Lifted backs are theater. Rejection sampling still chooses which faces land on the table."
      status={status}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage deck-lenormand ritual-fan-stage"
        ref={field}
        onPointerDown={(event) => {
          if (phase !== "pick") event.preventDefault();
          down(event);
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => recorder.endStroke()}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label={`${step}. ${status}`}
      >
        <p className="ritual-step eyebrow" aria-hidden="true">{step}</p>
        {phase === "sweep" && (
          <svg className="ritual-slashes" aria-hidden="true">
            <line className="ritual-guide" x1="12%" y1="46%" x2="88%" y2="46%" />
          </svg>
        )}
        {phase === "sweep" && trail.length > 1 && (
          <svg className="trail" aria-hidden="true">
            <path d={path} />
          </svg>
        )}
        {box.w > 0 && Array.from({ length: FAN }, (_, index) => {
          const at = pose(index);
          const lifted = picked.includes(index);
          const style = { transform: place(at), zIndex: lifted ? 40 : index };
          if (phase !== "pick") {
            return (
              <div key={index} className="ritual-body ritual-fan-card" style={style}>
                <CardBack />
              </div>
            );
          }
          return (
            <button
              key={index}
              type="button"
              className={`ritual-body ritual-fan-card ${lifted ? "is-lifted" : ""}`}
              style={style}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => tapCard(index)}
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover((current) => (current === index ? null : current))}
              onFocus={() => setHover(index)}
              onBlur={() => setHover((current) => (current === index ? null : current))}
              aria-pressed={lifted}
              aria-label={`Card ${index + 1}`}
            >
              <CardBack />
            </button>
          );
        })}
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}

function place(target: Target): string {
  return `translate(${target.x}px, ${target.y}px) translate(-50%, -50%) rotate(${target.angle ?? 0}rad)`;
}

function fanAngle(index: number): number {
  return ((-54 + (108 * index) / (FAN - 1)) * Math.PI) / 180;
}

function fanTargets(width: number, height: number, opened: number, hover: number | null, picked: number[]): Target[] {
  const pivotX = width / 2;
  const pivotY = height * 0.96;
  const openArm = Math.min(height * 0.58, 156);
  const shutArm = Math.min(height * 0.5, 136);
  return Array.from({ length: FAN }, (_, index) => {
    const open = index < opened;
    const angle = open ? fanAngle(index) : (index - (FAN - 1) / 2) * 0.004;
    const lift = picked.includes(index) ? 34 : hover === index ? 20 : 0;
    const arm = (open ? openArm : shutArm) + lift;
    return {
      x: pivotX + Math.sin(angle) * arm + (open ? 0 : (index - (FAN - 1) / 2) * 0.15),
      y: pivotY - Math.cos(angle) * arm - (open ? 0 : index * 0.22),
      angle,
    };
  });
}
