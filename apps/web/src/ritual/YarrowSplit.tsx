import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { RitualShell } from "./RitualShell";
import { prefersReducedMotion, useGestureRecorder } from "./useGestureRecorder";

const STALKS = 49;

export function YarrowSplit({
  onCut,
  busy,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
}) {
  const field = useRef<HTMLDivElement>(null);
  const recorder = useGestureRecorder(field);
  const [splits, setSplits] = useState(0);
  const [parting, setParting] = useState(0.5);
  const [active, setActive] = useState(false);
  const strokeStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const reduced = prefersReducedMotion();

  function reset() {
    recorder.clear();
    setSplits(0);
    setParting(0.5);
    setActive(false);
    strokeStart.current = null;
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (busy || splits >= 3) return;
    const result = recorder.beginStroke(event, "part");
    if (!result?.point) return;
    strokeStart.current = { ...result.point, t: result.t };
    setActive(true);
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (!active || !strokeStart.current) return;
    const result = recorder.moveStroke(event, "part");
    if (!result?.point) return;
    const width = field.current?.clientWidth ?? 1;
    setParting(Math.max(0.2, Math.min(0.8, result.point.x / width)));
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    if (!active || !strokeStart.current) {
      recorder.endStroke();
      return;
    }
    const point = recorder.pointOf(event);
    const dx = Math.abs(point.x - strokeStart.current.x);
    const dy = Math.abs(point.y - strokeStart.current.y);
    if (dx > 36 && dy < 70) {
      const width = field.current?.clientWidth ?? 1;
      const ratio = Math.max(0.2, Math.min(0.8, ((strokeStart.current.x + point.x) / 2) / width));
      recorder.record("split", event, true);
      recorder.push({ type: "ratio", t: performance.now(), x: ratio, y: splits + 1 });
      const next = splits + 1;
      setSplits(next);
      setParting(ratio);
      if (next >= 3) {
        const { samples, clientEntropy } = recorder.snapshot("cut");
        onCut(samples, clientEntropy);
      } else if (!reduced) {
        window.setTimeout(() => setParting(0.5), 550);
      } else {
        setParting(0.5);
      }
    }
    setActive(false);
    strokeStart.current = null;
    recorder.endStroke();
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (busy || splits >= 3) return;
    const ratio = 0.35 + splits * 0.12;
    recorder.record("split", undefined, true);
    recorder.push({ type: "ratio", t: performance.now(), x: ratio, y: splits + 1 });
    const next = splits + 1;
    setSplits(next);
    setParting(ratio);
    if (next >= 3) {
      const { samples, clientEntropy } = recorder.snapshot("cut");
      onCut(samples, clientEntropy);
    } else {
      window.setTimeout(() => setParting(0.5), reduced ? 0 : 550);
    }
  }

  const leftCount = Math.round(STALKS * parting);
  const rightCount = STALKS - leftCount;

  return (
    <RitualShell
      title="Three partings"
      body="Forty-nine stalks stand under one witness. Draw three horizontal strokes through the bundle. The partings seed the mix. The yarrow weights stay one, three, five, and seven in sixteen."
      status={splits >= 3 ? "Casting the lines." : `Parting ${splits + 1} of 3.`}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage ritual-yarrow"
        ref={field}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          setActive(false);
          recorder.endStroke();
        }}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label="Yarrow stalks. Draw three horizontal partings."
      >
        <div className="ritual-witness" aria-hidden="true" />
        <div className="ritual-bundle">
          <div className="ritual-half" style={{ width: `${parting * 100}%` }}>
            {Array.from({ length: leftCount }, (_, index) => (
              <i key={`l-${index}`} />
            ))}
          </div>
          <div className="ritual-half" style={{ width: `${(1 - parting) * 100}%` }}>
            {Array.from({ length: rightCount }, (_, index) => (
              <i key={`r-${index}`} />
            ))}
          </div>
        </div>
        <p className="quiet ritual-split-count">{splits === 1 ? "1 parting" : `${splits} partings`}</p>
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}
