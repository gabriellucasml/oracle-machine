import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { RitualShell } from "./RitualShell";
import { prefersReducedMotion, SAMPLE_MIN, useGestureRecorder } from "./useGestureRecorder";

export function CoinCup({
  onCut,
  busy,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
}) {
  const field = useRef<HTMLDivElement>(null);
  const recorder = useGestureRecorder(field);
  const [holding, setHolding] = useState(false);
  const [rattle, setRattle] = useState({ x: 0, y: 0 });
  const [released, setReleased] = useState(false);
  const holdStart = useRef(0);
  const lastPoint = useRef<{ x: number; y: number; t: number } | null>(null);
  const reversals = useRef(0);
  const lastDir = useRef(0);
  const reduced = prefersReducedMotion();

  function reset() {
    recorder.clear();
    setHolding(false);
    setRattle({ x: 0, y: 0 });
    setReleased(false);
    holdStart.current = 0;
    lastPoint.current = null;
    reversals.current = 0;
    lastDir.current = 0;
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (busy || released) return;
    const result = recorder.beginStroke(event, "cup");
    if (!result?.point) return;
    setHolding(true);
    holdStart.current = result.t;
    lastPoint.current = { ...result.point, t: result.t };
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (!holding) return;
    const result = recorder.moveStroke(event, "rattle");
    if (!result?.point || !lastPoint.current) return;
    const dx = result.point.x - lastPoint.current.x;
    const dy = result.point.y - lastPoint.current.y;
    const dir = Math.sign(dx) || Math.sign(dy);
    if (dir && lastDir.current && dir !== lastDir.current) reversals.current += 1;
    if (dir) lastDir.current = dir;
    setRattle({
      x: reduced ? 0 : Math.max(-10, Math.min(10, dx)),
      y: reduced ? 0 : Math.max(-10, Math.min(10, dy)),
    });
    lastPoint.current = { ...result.point, t: result.t };
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    if (!holding || busy) {
      recorder.endStroke();
      return;
    }
    const now = performance.now();
    const hold = now - holdStart.current;
    const point = recorder.pointOf(event);
    const speed = lastPoint.current
      ? Math.hypot(point.x - lastPoint.current.x, point.y - lastPoint.current.y) / Math.max(now - lastPoint.current.t, 1)
      : 0;
    recorder.record("release", event, true);
    recorder.push({ type: "hold", t: now, x: hold, y: reversals.current });
    recorder.push({ type: "speed", t: now + 0.001, x: speed, y: 0 });
    setHolding(false);
    setReleased(true);
    setRattle({ x: 0, y: 18 });
    recorder.endStroke();
    const { samples, clientEntropy } = recorder.snapshot("cut");
    onCut(samples, clientEntropy);
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (busy || released) return;
    recorder.record("cup", undefined, true);
    recorder.record("release", undefined, true);
    recorder.push({ type: "hold", t: performance.now(), x: 400, y: 2 });
    setReleased(true);
    const { samples, clientEntropy } = recorder.snapshot("cut");
    onCut(samples, clientEntropy);
  }

  return (
    <RitualShell
      title="Cup and release"
      body="Press and hold to cup the three coins. A small rattle while you hold them joins the mix. Release to cast. The coin weights stay one, one, three, and three in eight."
      status={holding ? "Rattle, then release." : released ? "Casting the lines." : "Press inside the circle to cup the coins."}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage ritual-coins"
        ref={field}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          setHolding(false);
          recorder.endStroke();
        }}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label="Three coins. Press, rattle, and release."
      >
        <svg className="ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" />
        </svg>
        <div
          className={`ritual-coin-set ${holding ? "is-held" : ""} ${released ? "is-dropped" : ""}`}
          style={{ transform: `translate(${rattle.x}px, ${rattle.y}px)` }}
        >
          {[0, 1, 2].map((index) => (
            <svg key={index} className="ritual-coin" viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" strokeWidth="2.4" />
              <rect x="14" y="14" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          ))}
        </div>
      </div>
      {busy && <p className="quiet">Casting</p>}
      {!holding && !released && recorder.sampleCount > 0 && recorder.sampleCount < SAMPLE_MIN && (
        <p className="quiet">Keep holding a moment longer.</p>
      )}
    </RitualShell>
  );
}
