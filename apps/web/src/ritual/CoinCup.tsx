import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { bodyAt, pushFromPoint, springToward, swirlAround, usePhysics, type Target, type Vec } from "./physics";
import { RitualShell } from "./RitualShell";
import { useGestureRecorder } from "./useGestureRecorder";

const COINS = 3;
const CUP_GOAL = 320;
const CAST_SPIN = [16, -20, 13] as const;

type Phase = "cup" | "ready" | "cast";

export function CoinCup({
  onCut,
  busy,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
}) {
  const field = useRef<HTMLDivElement>(null);
  const recorder = useGestureRecorder(field);
  const [phase, setPhase] = useState<Phase>("cup");
  const [holding, setHolding] = useState(false);
  const [short, setShort] = useState(false);
  const [progress, setProgress] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [placed, setPlaced] = useState(0);
  const [seed, setSeed] = useState(0);
  const holdStart = useRef(0);
  const lastPoint = useRef<{ x: number; y: number; t: number } | null>(null);
  const reversals = useRef(0);
  const lastDir = useRef(0);
  const travel = useRef(0);
  const pointerRef = useRef<Vec | null>(null);
  const holdingRef = useRef(false);
  const phaseRef = useRef<Phase>("cup");
  const castTimer = useRef<number | null>(null);
  const seedKey = useRef("");
  const physics = usePhysics(COINS);

  phaseRef.current = phase;

  physics.tickRef.current = (bodies, dt) => {
    const el = field.current;
    if (!el) return;
    const mode = phaseRef.current === "cast" ? "drop" : holdingRef.current ? "hand" : "rest";
    const targets = coinTargets(el.clientWidth, el.clientHeight, mode, pointerRef.current);
    const hand = pointerRef.current;
    bodies.forEach((body, index) => {
      const target = targets[index];
      if (!target) return;
      if (mode === "hand" && hand) {
        springToward(body, target, 58, 10, dt);
        pushFromPoint(body, hand, 56, 1700, dt);
        swirlAround(body, hand, 11, dt);
      } else if (mode === "drop") {
        springToward(body, { x: target.x, y: target.y }, 34, 8, dt);
        body.av *= Math.exp(-0.45 * dt);
      } else {
        springToward(body, target, 70, 14, dt);
      }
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
    const targets = coinTargets(box.w, box.h, "rest", null);
    physics.bodiesRef.current.forEach((body, index) => {
      const target = targets[index];
      if (!target) return;
      Object.assign(body, bodyAt(target.x, target.y, target.angle ?? 0));
    });
    setPlaced((value) => value + 1);
  }, [seed, box.w, box.h, physics.bodiesRef]);

  useEffect(() => () => {
    if (castTimer.current !== null) window.clearTimeout(castTimer.current);
  }, []);

  function reset() {
    if (castTimer.current !== null) window.clearTimeout(castTimer.current);
    castTimer.current = null;
    recorder.clear();
    phaseRef.current = "cup";
    setPhase("cup");
    holdingRef.current = false;
    setHolding(false);
    setShort(false);
    setProgress(0);
    holdStart.current = 0;
    lastPoint.current = null;
    reversals.current = 0;
    lastDir.current = 0;
    travel.current = 0;
    pointerRef.current = null;
    setSeed((value) => value + 1);
  }

  function kick() {
    physics.bodiesRef.current.forEach((body, index) => {
      const spin = CAST_SPIN[index] ?? 12;
      body.vx = (index - 1) * 280;
      body.vy = 420 + index * 55;
      if (physics.reduced) {
        body.av = 0;
        body.angle = index * 0.2;
        return;
      }
      body.av = spin;
      body.angle += spin * 0.35;
    });
  }

  function finishCast() {
    const cast = recorder.snapshot("cut");
    castTimer.current = window.setTimeout(
      () => onCut(cast.samples, cast.clientEntropy),
      physics.reduced ? 0 : 880,
    );
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (busy || phase === "cast") return;
    const result = recorder.beginStroke(event, "cup");
    if (!result?.point) return;
    holdingRef.current = true;
    setHolding(true);
    setShort(false);
    holdStart.current = result.t;
    lastPoint.current = { ...result.point, t: result.t };
    pointerRef.current = result.point;
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (!holdingRef.current) return;
    const result = recorder.moveStroke(event, "rattle");
    if (!result?.point || !lastPoint.current) return;
    const dx = result.point.x - lastPoint.current.x;
    const dy = result.point.y - lastPoint.current.y;
    const dir = Math.sign(dx) || Math.sign(dy);
    if (dir && lastDir.current && dir !== lastDir.current) reversals.current += 1;
    if (dir) lastDir.current = dir;
    travel.current += Math.hypot(dx, dy);
    const next = Math.min(travel.current / CUP_GOAL, 1);
    setProgress(next);
    if (next >= 1) setPhase("ready");
    pointerRef.current = result.point;
    lastPoint.current = { ...result.point, t: result.t };
  }

  function release(event: ReactPointerEvent<HTMLDivElement>) {
    if (!holdingRef.current || busy || phase === "cast") {
      recorder.endStroke();
      return;
    }
    const now = performance.now();
    const point = recorder.pointOf(event);
    if (lastPoint.current) {
      travel.current += Math.hypot(point.x - lastPoint.current.x, point.y - lastPoint.current.y);
      setProgress(Math.min(travel.current / CUP_GOAL, 1));
    }
    pointerRef.current = null;
    holdingRef.current = false;
    setHolding(false);
    if (travel.current < CUP_GOAL) {
      setShort(true);
      recorder.endStroke();
      return;
    }
    const speed = lastPoint.current
      ? Math.hypot(point.x - lastPoint.current.x, point.y - lastPoint.current.y) / Math.max(now - lastPoint.current.t, 1)
      : 0;
    recorder.record("release", event, true);
    recorder.push({ type: "hold", t: now, x: now - holdStart.current, y: reversals.current });
    recorder.push({ type: "speed", t: now + 0.001, x: speed, y: 0 });
    phaseRef.current = "cast";
    setPhase("cast");
    kick();
    recorder.endStroke();
    finishCast();
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (busy || phase === "cast") return;
    recorder.record("cup", undefined, true);
    recorder.record("release", undefined, true);
    recorder.push({ type: "hold", t: performance.now(), x: 400, y: 2 });
    setProgress(1);
    phaseRef.current = "cast";
    setPhase("cast");
    holdingRef.current = false;
    setHolding(false);
    pointerRef.current = null;
    kick();
    finishCast();
  }

  const step = phase === "cup" ? "1 · Cup" : "2 · Cast";
  const status = phase === "cast"
    ? "Casting the lines."
    : phase === "ready"
      ? "Release to cast."
      : short
        ? "Keep rattling until the ring fills."
        : "Press and rattle inside the circle until the ring fills.";
  const mode = phase === "cast" ? "drop" : holding ? "hand" : "rest";
  const targets = coinTargets(box.w, box.h, mode, pointerRef.current);
  const dash = 2 * Math.PI * 46;

  function pose(index: number): Target {
    void physics.frame;
    const body = physics.bodiesRef.current[index];
    if (!physics.reduced && body && placed > 0) return body;
    return targets[index] ?? { x: box.w / 2, y: box.h / 2, angle: 0 };
  }

  return (
    <RitualShell
      title="Cup and release"
      body="Press and hold inside the circle and rattle until the ring fills, then release. The coin weights stay one, one, three, and three in eight."
      status={status}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage ritual-coins"
        ref={field}
        onPointerDown={(event) => {
          event.preventDefault();
          down(event);
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={() => {
          holdingRef.current = false;
          setHolding(false);
          pointerRef.current = null;
          recorder.endStroke();
        }}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label={`${step}. ${status}`}
      >
        <p className="ritual-step eyebrow" aria-hidden="true">{step}</p>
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
        {box.w > 0 && Array.from({ length: COINS }, (_, index) => {
          const at = pose(index);
          return (
            <div
              key={index}
              className={`ritual-body ritual-coin-body ${phase === "cast" ? "is-flipping" : ""}`}
              style={{ transform: place(at, phase === "cast"), zIndex: index }}
            >
              <svg className="ritual-coin" viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="15" fill="var(--bg)" stroke="currentColor" strokeWidth="2.4" />
                <rect x="14" y="14" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </div>
          );
        })}
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}

function place(target: Target, flipping = false): string {
  const angle = target.angle ?? 0;
  if (flipping) {
    return `translate(${target.x}px, ${target.y}px) translate(-50%, -50%) rotateY(${angle}rad) rotateZ(${angle * 0.14}rad)`;
  }
  return `translate(${target.x}px, ${target.y}px) translate(-50%, -50%) rotate(${angle}rad)`;
}

function coinTargets(width: number, height: number, mode: "rest" | "hand" | "drop", pointer: Vec | null): Target[] {
  const cx = width / 2;
  const cy = height / 2;
  if (mode === "drop") {
    return [
      { x: cx - 78, y: cy + 78 },
      { x: cx + 6, y: cy + 98 },
      { x: cx + 84, y: cy + 62 },
    ];
  }
  if (mode === "hand" && pointer) {
    return [
      { x: pointer.x - 18, y: pointer.y + 8, angle: -0.3 },
      { x: pointer.x + 4, y: pointer.y - 16, angle: 0.1 },
      { x: pointer.x + 20, y: pointer.y + 10, angle: 0.35 },
    ];
  }
  return [
    { x: cx - 48, y: cy + 16, angle: -0.08 },
    { x: cx + 2, y: cy - 36, angle: 0.04 },
    { x: cx + 50, y: cy + 18, angle: 0.12 },
  ];
}
