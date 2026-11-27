import { useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { CardBack } from "./CardBack";
import { RitualShell } from "./RitualShell";
import { prefersReducedMotion, useGestureRecorder } from "./useGestureRecorder";

const FAN = 36;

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
  const [opened, setOpened] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [phase, setPhase] = useState<"sweep" | "pick">("sweep");
  const sweepStart = useRef<{ x: number; t: number } | null>(null);
  const reduced = prefersReducedMotion();

  const angles = useMemo(
    () => Array.from({ length: FAN }, (_, index) => -54 + (108 * index) / (FAN - 1)),
    [],
  );

  function reset() {
    recorder.clear();
    setOpened(0);
    setPicked([]);
    setPhase("sweep");
    sweepStart.current = null;
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "sweep") return;
    const result = recorder.beginStroke(event, "sweep");
    if (!result?.point) return;
    sweepStart.current = { x: result.point.x, t: result.t };
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "sweep") return;
    const result = recorder.moveStroke(event, "sweep");
    if (!result?.point || !sweepStart.current) return;
    const width = field.current?.clientWidth ?? 1;
    const travel = Math.max(0, result.point.x - sweepStart.current.x);
    const next = reduced ? FAN : Math.min(FAN, Math.floor((travel / Math.max(width * 0.55, 1)) * FAN) + 1);
    setOpened(next);
    if (next >= FAN) {
      setPhase("pick");
      recorder.endStroke();
    }
  }

  function up() {
    if (phase === "sweep" && opened >= FAN * 0.85) {
      setOpened(FAN);
      setPhase("pick");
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
    if (next.length >= pickCount) {
      const { samples, clientEntropy } = recorder.snapshot("cut");
      onCut(samples, clientEntropy);
    }
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (phase === "sweep") {
      recorder.record("sweep", undefined, true);
      setOpened(FAN);
      setPhase("pick");
    } else {
      const remaining = Array.from({ length: FAN }, (_, index) => index).filter((index) => !picked.includes(index));
      const nextIndex = remaining[0];
      if (nextIndex !== undefined) tapCard(nextIndex);
    }
  }

  const status =
    phase === "sweep"
      ? "Sweep across the canvas to unfurl the thirty-six."
      : `Tap ${pickCount - picked.length} more card${pickCount - picked.length === 1 ? "" : "s"}. The taps seed the mix; the deal still comes from the sampler.`;

  return (
    <RitualShell
      title="Fan and pick"
      body="Unfurl the deck in one horizontal sweep, then tap the line. Lifted backs are theater. Rejection sampling still chooses which faces land on the table."
      status={status}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage deck-lenormand ritual-fan-stage"
        ref={field}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => recorder.endStroke()}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label="Lenormand fan. Sweep to open, then tap cards."
      >
        <div className="ritual-fan">
          {angles.map((angle, index) => {
            const visible = index < opened;
            const lifted = picked.includes(index);
            return (
              <button
                key={index}
                type="button"
                className={`ritual-fan-card ${visible ? "is-open" : ""} ${lifted ? "is-lifted" : ""}`}
                style={{
                  transform: `translate(-50%, -20%) rotate(${angle}deg) translateY(${lifted ? -28 : 0}px)`,
                  transitionDelay: reduced ? "0ms" : `${Math.min(index, opened) * 8}ms`,
                }}
                disabled={phase !== "pick" || busy || lifted}
                onClick={() => tapCard(index)}
                aria-label={`Card ${index + 1}`}
              >
                <CardBack />
              </button>
            );
          })}
        </div>
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}
