import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { RitualOpele } from "./OpeleParts";
import { RitualShell } from "./RitualShell";
import { prefersReducedMotion, useGestureRecorder } from "./useGestureRecorder";

export function OpeleFlick({
  onCut,
  busy,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
}) {
  const field = useRef<HTMLDivElement>(null);
  const recorder = useGestureRecorder(field);
  const [swing, setSwing] = useState(0);
  const [phase, setPhase] = useState<"idle" | "held" | "cast">("idle");
  const grip = useRef<{ x: number; y: number; t: number } | null>(null);
  const peak = useRef(0);
  const reduced = prefersReducedMotion();

  function reset() {
    recorder.clear();
    setSwing(0);
    setPhase("idle");
    grip.current = null;
    peak.current = 0;
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (busy || phase === "cast") return;
    const result = recorder.beginStroke(event, "grip");
    if (!result?.point) return;
    grip.current = { ...result.point, t: result.t };
    setPhase("held");
    peak.current = 0;
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "held" || !grip.current) return;
    const result = recorder.moveStroke(event, "drag");
    if (!result?.point) return;
    const dx = result.point.x - grip.current.x;
    const dy = result.point.y - grip.current.y;
    const pull = Math.max(-28, Math.min(28, dx * 0.18 + dy * 0.08));
    setSwing(reduced ? 0 : pull);
    peak.current = Math.max(peak.current, Math.hypot(dx, dy));
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "held" || !grip.current) {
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
    setPhase("cast");
    setSwing(reduced ? 0 : Math.max(-18, Math.min(18, -dy * 0.12)));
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
    setPhase("cast");
    const { samples, clientEntropy } = recorder.snapshot("cut");
    onCut(samples, clientEntropy);
  }

  return (
    <RitualShell
      title="Cast the chain"
      body="Take the top ring, draw it back, and release. The swing seeds the mix. The eight shells on the reading are the fair bits of the cast, not the flick."
      status={phase === "held" ? "Pull back, then release." : phase === "cast" ? "Casting the figure." : "Grip the ring at the top of the chain."}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage ritual-opele-stage"
        ref={field}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          setPhase("idle");
          setSwing(0);
          recorder.endStroke();
        }}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label="Ọ̀pẹ̀lẹ̀. Grip the ring, pull back, and release."
      >
        <div className={`ritual-opele-wrap ${phase}`}>
          <RitualOpele swing={swing} />
        </div>
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}
