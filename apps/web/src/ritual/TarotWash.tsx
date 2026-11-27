import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { CardBack } from "./CardBack";
import { RitualShell } from "./RitualShell";
import { prefersReducedMotion, useGestureRecorder } from "./useGestureRecorder";

type Phase = "wash" | "cut" | "pick";

const WASH_MS = 1500;

export function TarotWash({
  onCut,
  busy,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
}) {
  const field = useRef<HTMLDivElement>(null);
  const recorder = useGestureRecorder(field);
  const [phase, setPhase] = useState<Phase>("wash");
  const [washMs, setWashMs] = useState(0);
  const [cuts, setCuts] = useState<number[]>([]);
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([]);
  const washStart = useRef(0);
  const washAccum = useRef(0);
  const slashStart = useRef<{ x: number; y: number; t: number } | null>(null);

  const washProgress = Math.min(washMs / WASH_MS, 1);
  const dash = 2 * Math.PI * 46;
  const path = trail.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");

  function reset() {
    recorder.clear();
    setPhase("wash");
    setWashMs(0);
    setCuts([]);
    setTrail([]);
    washStart.current = 0;
    washAccum.current = 0;
    slashStart.current = null;
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    const result = recorder.beginStroke(event, phase === "wash" ? "wash" : "slash");
    if (!result?.point) return;
    if (phase === "wash") {
      washStart.current = result.t;
      setTrail((current) => [...current.slice(-80), result.point!]);
    } else if (phase === "cut") {
      slashStart.current = { ...result.point, t: result.t };
    }
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    const result = recorder.moveStroke(event, phase === "wash" ? "wash" : "slash");
    if (!result?.point) return;
    if (phase === "wash") {
      setTrail((current) => [...current.slice(-80), result.point!]);
      if (washStart.current) {
        const next = washAccum.current + (result.t - washStart.current);
        washStart.current = result.t;
        washAccum.current = next;
        setWashMs(next);
        if (next >= WASH_MS) {
          recorder.endStroke();
          setPhase("cut");
          setTrail([]);
        }
      }
    }
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase === "wash" && washStart.current) {
      washAccum.current += performance.now() - washStart.current;
      washStart.current = 0;
      setWashMs(washAccum.current);
      if (washAccum.current >= WASH_MS) setPhase("cut");
    }
    if (phase === "cut" && slashStart.current) {
      const point = recorder.pointOf(event);
      const dy = Math.abs(point.y - slashStart.current.y);
      const dx = Math.abs(point.x - slashStart.current.x);
      if (dx > 40 && dy < 60) {
        const height = (slashStart.current.y + point.y) / 2;
        const next = [...cuts, height].slice(0, 2);
        setCuts(next);
        recorder.record("cut", event, true);
        if (next.length >= 2) setPhase("pick");
      }
      slashStart.current = null;
    }
    recorder.endStroke();
  }

  function pickPacket(index: number) {
    if (phase !== "pick" || busy) return;
    recorder.record("packet", undefined, true);
    recorder.push({ type: "packet", t: performance.now(), x: index, y: cuts[0] ?? 0 });
    const { samples, clientEntropy } = recorder.snapshot("cut");
    onCut(samples, clientEntropy);
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (phase === "wash") {
      recorder.record("wash", undefined, true);
      washAccum.current = WASH_MS;
      setWashMs(WASH_MS);
      setPhase("cut");
    } else if (phase === "cut") {
      const height = 80 + cuts.length * 50;
      recorder.record("cut", undefined, true);
      const next = [...cuts, height];
      setCuts(next);
      if (next.length >= 2) setPhase("pick");
    } else if (phase === "pick") {
      pickPacket(1);
    }
  }

  const status =
    phase === "wash"
      ? "Wash the deck in a loose circle until the ring fills."
      : phase === "cut"
        ? `Draw ${2 - cuts.length} horizontal cut${2 - cuts.length === 1 ? "" : "s"} across the stack.`
        : "Tap the packet that goes on top. The packet only seeds the mix.";

  const reduced = prefersReducedMotion();
  const sortedCuts = [...cuts].sort((a, b) => a - b);

  return (
    <RitualShell
      title="Wash and cut"
      body="Swirl the stack, cut it twice, then tap a packet. The gesture is hashed into the seed. Fisher–Yates still deals the seventy-eight."
      status={status}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage deck-tarot"
        ref={field}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => recorder.endStroke()}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label="Tarot wash and cut. Swirl, slash twice, then choose a packet."
      >
        {phase === "wash" && (
          <>
            <svg className="ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" />
              <circle
                cx="50"
                cy="50"
                r="46"
                className="progress"
                style={{ strokeDasharray: `${dash}`, strokeDashoffset: `${dash * (1 - washProgress)}` }}
              />
            </svg>
            <svg className="trail" aria-hidden="true">
              <path d={path} />
            </svg>
            <div className="ritual-stack">
              {[0, 1, 2].map((layer) => (
                <CardBack key={layer} className="ritual-stack-card" style={{ transform: `translate(${layer * 1.5}px, ${-layer * 1.5}px)` }} />
              ))}
            </div>
          </>
        )}
        {(phase === "cut" || phase === "pick") && (
          <div className={`ritual-packets ${phase === "pick" ? "is-pick" : ""}`}>
            {[0, 1, 2].map((index) => {
              const offset = phase === "pick" || reduced ? (index - 1) * 108 : 0;
              return (
                <button
                  key={index}
                  type="button"
                  className="ritual-packet"
                  style={{ transform: `translateX(${offset}px)` }}
                  disabled={phase !== "pick" || busy}
                  onClick={() => pickPacket(index)}
                  aria-label={`Packet ${index + 1}`}
                >
                  <CardBack />
                </button>
              );
            })}
            {phase === "cut" && (
              <svg className="ritual-slashes" aria-hidden="true">
                {sortedCuts.map((y, index) => (
                  <line key={index} x1="8%" y1={y} x2="92%" y2={y} />
                ))}
              </svg>
            )}
          </div>
        )}
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}
