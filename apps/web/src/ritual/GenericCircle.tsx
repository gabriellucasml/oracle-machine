import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { RitualShell } from "./RitualShell";
import { SAMPLE_MIN, useGestureRecorder } from "./useGestureRecorder";

export function GenericCircle({
  onCut,
  busy,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
}) {
  const field = useRef<HTMLDivElement>(null);
  const recorder = useGestureRecorder(field);
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([]);
  const ready = recorder.sampleCount >= SAMPLE_MIN;
  const progress = Math.min(recorder.sampleCount / 12, 1);
  const dash = 2 * Math.PI * 46;
  const path = trail.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    const result = recorder.beginStroke(event);
    if (result?.point) setTrail((current) => [...current.slice(-80), result.point!]);
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    const result = recorder.moveStroke(event);
    if (result?.point) setTrail((current) => [...current.slice(-80), result.point!]);
  }

  function reset() {
    recorder.clear();
    setTrail([]);
  }

  function submit() {
    const { samples, clientEntropy } = recorder.snapshot("cut");
    onCut(samples, clientEntropy);
  }

  return (
    <RitualShell
      title="Shuffle"
      body="Draw through the circle, or tap it. The timing of the gesture is hashed with atmospheric noise, when it can be reached, and with entropy from this machine. The gesture seeds the mix. It does not pick the figure."
      status={`${recorder.sampleCount} gesture samples. ${ready ? "You can cut." : `${SAMPLE_MIN - recorder.sampleCount} more, then cut.`}`}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field"
        ref={field}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => recorder.endStroke()}
        onPointerCancel={() => recorder.endStroke()}
        onKeyDown={(event) => {
          if (event.key !== " " && event.key !== "Enter") return;
          event.preventDefault();
          recorder.record("press", undefined, true);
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
      <button className="primary" type="button" disabled={!ready || busy} onClick={submit}>
        {busy ? "Casting" : "Cut"}
      </button>
    </RitualShell>
  );
}
