import { useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { RitualOpele } from "./OpeleParts";
import { bodyAt, springToward, usePhysics } from "./physics";
import { RitualShell } from "./RitualShell";
import { useGestureRecorder } from "./useGestureRecorder";

type Phase = "idle" | "held" | "cast";

export function OpeleFlick({
  onCut,
  busy,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
}) {
  const field = useRef<HTMLDivElement>(null);
  const recorder = useGestureRecorder(field);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pull, setPull] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [placed, setPlaced] = useState(0);
  const [seed, setSeed] = useState(0);
  const grip = useRef<{ x: number; y: number; t: number } | null>(null);
  const peak = useRef(0);
  const angleRef = useRef(0);
  const phaseRef = useRef<Phase>("idle");
  const seedKey = useRef("");
  const physics = usePhysics(1);

  physics.tickRef.current = (bodies, dt) => {
    const body = bodies[0];
    if (!body) return;
    const current = phaseRef.current;
    const target = current === "held" ? angleRef.current : 0;
    const stiffness = current === "held" ? 90 : current === "cast" ? 22 : 40;
    const damping = current === "held" ? 16 : current === "cast" ? 3.2 : 12;
    springToward(body, { x: body.x, y: body.y, angle: target }, stiffness, damping, dt);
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
    const body = physics.bodiesRef.current[0];
    if (body) Object.assign(body, bodyAt(box.w / 2, box.h / 2, 0));
    setPlaced((value) => value + 1);
  }, [seed, box.w, box.h, physics.bodiesRef]);

  function reset() {
    recorder.clear();
    phaseRef.current = "idle";
    setPhase("idle");
    grip.current = null;
    peak.current = 0;
    angleRef.current = 0;
    setPull(0);
    setSeed((value) => value + 1);
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (busy || phase === "cast") return;
    const result = recorder.beginStroke(event, "grip");
    if (!result?.point) return;
    grip.current = { ...result.point, t: result.t };
    phaseRef.current = "held";
    setPhase("held");
    peak.current = 0;
    angleRef.current = 0;
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (phaseRef.current !== "held" || !grip.current) return;
    const result = recorder.moveStroke(event, "drag");
    if (!result?.point) return;
    const dx = result.point.x - grip.current.x;
    const dy = result.point.y - grip.current.y;
    const next = Math.max(-0.62, Math.min(0.62, dx * 0.0032 + dy * 0.0016));
    angleRef.current = next;
    setPull(next);
    const chain = physics.bodiesRef.current[0];
    if (chain) chain.angle = next;
    peak.current = Math.max(peak.current, Math.hypot(dx, dy));
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    if (phaseRef.current !== "held" || !grip.current) {
      recorder.endStroke();
      return;
    }
    const point = recorder.pointOf(event);
    const now = performance.now();
    const dx = point.x - grip.current.x;
    const dy = point.y - grip.current.y;
    const dt = Math.max(now - grip.current.t, 1);
    const accel = Math.hypot(dx, dy) / dt;
    const angle = Math.atan2(dy, dx);
    recorder.record("flick", event, true);
    recorder.push({ type: "angle", t: now, x: angle, y: peak.current });
    recorder.push({ type: "accel", t: now + 0.001, x: accel, y: dy });
    const body = physics.bodiesRef.current[0];
    if (body) body.av = Math.max(-7, Math.min(7, (-dy / dt) * 0.02));
    phaseRef.current = "cast";
    setPhase("cast");
    recorder.endStroke();
    const { samples, clientEntropy } = recorder.snapshot("cut");
    onCut(samples, clientEntropy);
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (busy || phase === "cast") return;
    recorder.record("grip", undefined, true);
    recorder.record("flick", undefined, true);
    recorder.push({ type: "angle", t: performance.now(), x: -1.2, y: 40 });
    const body = physics.bodiesRef.current[0];
    if (body) body.av = physics.reduced ? 0 : 4.5;
    phaseRef.current = "cast";
    setPhase("cast");
    const { samples, clientEntropy } = recorder.snapshot("cut");
    onCut(samples, clientEntropy);
  }

  const step = phase === "idle" ? "1 · Grip" : "2 · Cast";
  const status = phase === "idle"
    ? "Grip the ring and pull it back."
    : phase === "held"
      ? "Release to cast the chain."
      : "Casting the figure.";
  const body = physics.bodiesRef.current[0];
  const angle = phase === "held"
    ? pull
    : !physics.reduced && body && placed > 0 ? body.angle : 0;

  return (
    <RitualShell
      title="Cast the chain"
      body="Take the top ring, draw it back, and release. The swing seeds the mix. The eight shells on the reading are the fair bits of the cast, not the flick."
      status={status}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage ritual-opele-stage"
        ref={field}
        onPointerDown={(event) => {
          event.preventDefault();
          down(event);
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          phaseRef.current = "idle";
          setPhase("idle");
          angleRef.current = 0;
          setPull(0);
          recorder.endStroke();
        }}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label={`${step}. ${status}`}
      >
        <p className="ritual-step eyebrow" aria-hidden="true">{step}</p>
        <div className="ritual-opele-wrap">
          <RitualOpele angle={(angle * 180) / Math.PI} grip={phase !== "cast"} />
        </div>
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}
