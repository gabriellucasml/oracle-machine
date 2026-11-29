import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { CardBack } from "./CardBack";
import { bodyAt, pushFromPoint, springToward, swirlAround, usePhysics, type Target, type Vec } from "./physics";
import { RitualShell } from "./RitualShell";
import { useGestureRecorder } from "./useGestureRecorder";

type Phase = "wash" | "cut" | "pick";

const WASH_TURNS = 1.5;
const WASH_GOAL = WASH_TURNS * Math.PI * 2;
const CARD_COUNT = 8;
const PACKET_COUNT = 3;
const PACKET_NAME = ["Top packet", "Middle packet", "Bottom packet"] as const;
const STEP_LABEL = { wash: "1 · Wash", cut: "2 · Cut", pick: "3 · Choose" } as const;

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
  const [washProgress, setWashProgress] = useState(0);
  const [cuts, setCuts] = useState<number[]>([]);
  const [trail, setTrail] = useState<Vec[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [placed, setPlaced] = useState(0);
  const turned = useRef(0);
  const lastAngle = useRef<number | null>(null);
  const slashStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const pointerRef = useRef<Vec | null>(null);
  const castTimer = useRef<number | null>(null);
  const count = phase === "wash" ? CARD_COUNT : PACKET_COUNT;
  const physics = usePhysics(count);

  const washProgressRef = useRef(washProgress);
  const cutsRef = useRef(cuts);
  const hoverRef = useRef(hover);
  const chosenRef = useRef(chosen);
  const phaseRef = useRef(phase);
  washProgressRef.current = washProgress;
  cutsRef.current = cuts;
  hoverRef.current = hover;
  chosenRef.current = chosen;
  phaseRef.current = phase;

  physics.tickRef.current = (bodies, dt) => {
    const el = field.current;
    if (!el) return;
    const width = el.clientWidth;
    const height = el.clientHeight;
    const current = phaseRef.current;
    const targets = current === "wash"
      ? washTargets(pointerRef.current, width, height, washProgressRef.current)
      : packetTargets(width, height, cutsRef.current.length, hoverRef.current, chosenRef.current);
    const origin = { x: width / 2, y: height / 2 };
    bodies.forEach((body, index) => {
      const target = targets[index];
      if (!target) return;
      springToward(body, target, 70, 14, dt);
      if (current === "wash" && pointerRef.current) {
        pushFromPoint(body, pointerRef.current, 88, 2200, dt);
        swirlAround(body, origin, 9, dt);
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
    if (phase === "pick") return;
    const el = field.current;
    if (!el) return;
    const width = el.clientWidth;
    const height = el.clientHeight;
    const bodies = physics.bodiesRef.current;
    if (phase === "wash") {
      bodies.forEach((body, index) => {
        Object.assign(body, bodyAt(width / 2 + (index - 3) * 1.1, height / 2 - index * 0.45, (index - 3) * 0.02));
      });
    } else {
      bodies.forEach((body, index) => {
        Object.assign(body, bodyAt(width / 2 + (index - 1) * 2, height / 2 + index, (index - 1) * 0.04));
      });
    }
    setPlaced((value) => value + 1);
  }, [phase, physics.bodiesRef]);

  useEffect(() => () => {
    if (castTimer.current !== null) window.clearTimeout(castTimer.current);
  }, []);

  function reset() {
    if (castTimer.current !== null) window.clearTimeout(castTimer.current);
    castTimer.current = null;
    recorder.clear();
    setPhase("wash");
    setWashProgress(0);
    turned.current = 0;
    lastAngle.current = null;
    setCuts([]);
    setTrail([]);
    setHover(null);
    setChosen(null);
    pointerRef.current = null;
    slashStart.current = null;
  }

  function noteTurn(point: Vec) {
    const el = field.current;
    if (!el) return;
    const originX = el.clientWidth / 2;
    const originY = el.clientHeight / 2;
    const dx = point.x - originX;
    const dy = point.y - originY;
    if (Math.hypot(dx, dy) < 48) {
      lastAngle.current = null;
      return;
    }
    const angle = Math.atan2(dy, dx);
    if (lastAngle.current !== null) {
      let delta = angle - lastAngle.current;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      if (Math.abs(delta) > 0.01) turned.current += Math.abs(delta);
    }
    lastAngle.current = angle;
    const next = Math.min(turned.current / WASH_GOAL, 1);
    setWashProgress(next);
    if (turned.current >= WASH_GOAL) {
      recorder.endStroke();
      pointerRef.current = null;
      setTrail([]);
      setPhase("cut");
    }
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase === "pick") return;
    if (event.target instanceof Element && event.target.closest("button")) return;
    const result = recorder.beginStroke(event, phase === "wash" ? "wash" : "slash");
    if (!result?.point) return;
    pointerRef.current = result.point;
    if (phase === "wash") {
      setTrail((current) => [...current.slice(-80), result.point!]);
    } else {
      slashStart.current = { ...result.point, t: result.t };
      setTrail([result.point]);
    }
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase === "pick") return;
    const result = recorder.moveStroke(event, phase === "wash" ? "wash" : "slash");
    if (!result?.point) return;
    pointerRef.current = result.point;
    setTrail((current) => [...current.slice(-80), result.point!]);
    if (phase === "wash") noteTurn(result.point);
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    pointerRef.current = null;
    if (phase === "pick") return;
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
      setTrail([]);
    }
    lastAngle.current = null;
    recorder.endStroke();
  }

  function pickPacket(index: number) {
    if (phase !== "pick" || busy || chosen !== null) return;
    setChosen(index);
    setHover(null);
    recorder.record("packet", undefined, true);
    recorder.push({ type: "packet", t: performance.now(), x: index, y: cuts[0] ?? 0 });
    const cast = recorder.snapshot("cut");
    castTimer.current = window.setTimeout(() => onCut(cast.samples, cast.clientEntropy), physics.reduced ? 0 : 420);
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.target instanceof Element && event.target.closest("button")) return;
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (phase === "wash") {
      recorder.record("wash", undefined, true);
      turned.current = WASH_GOAL;
      setWashProgress(1);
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
      ? "Stir the deck in a circle around the stack until the ring fills."
      : phase === "cut"
        ? cuts.length === 0
          ? "Draw a horizontal cut across the stack."
          : "The top packet is free. Draw one more cut across what remains."
        : "Choose the packet that goes on top.";

  const targets = phase === "wash"
    ? washTargets(null, box.w, box.h, washProgress)
    : packetTargets(box.w, box.h, cuts.length, hover, chosen);
  const dash = 2 * Math.PI * 46;
  const path = trail.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const sortedCuts = [...cuts].sort((a, b) => a - b);

  function pose(index: number): Target {
    const body = physics.bodiesRef.current[index];
    if (!physics.reduced && body && placed > 0) return body;
    return targets[index] ?? { x: box.w / 2, y: box.h / 2, angle: 0 };
  }

  return (
    <RitualShell
      title="Wash and cut"
      body="Circle the deck until the ring fills, cut the stack twice, then choose the packet that goes on top. The gesture is hashed into the seed. Fisher–Yates still deals the seventy-eight."
      status={status}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage deck-tarot"
        ref={field}
        onPointerDown={(event) => {
          if (phase !== "pick") event.preventDefault();
          down(event);
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          pointerRef.current = null;
          recorder.endStroke();
        }}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label={`${STEP_LABEL[phase]}. ${status}`}
      >
        <p className="ritual-step eyebrow" aria-hidden="true">{STEP_LABEL[phase]}</p>
        {phase === "wash" && (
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
        )}
        {(phase === "wash" || phase === "cut") && trail.length > 1 && (
          <svg className="trail" aria-hidden="true">
            <path d={path} />
          </svg>
        )}
        {phase === "wash" && box.w > 0 && physics.bodiesRef.current.map((_, index) => {
          const at = pose(index);
          return (
            <div
              key={index}
              className="ritual-body"
              style={{ transform: place(at), zIndex: index }}
            >
              <CardBack />
            </div>
          );
        })}
        {phase !== "wash" && box.w > 0 && Array.from({ length: PACKET_COUNT }, (_, index) => {
          const at = pose(index);
          const live = phase === "pick" && chosen === null && !busy;
          const dim = chosen !== null && chosen !== index;
          const style = { transform: place(at), zIndex: chosen === index ? 3 : hover === index ? 2 : index };
          const pile = (
            <span className="ritual-pile">
              {[0, 1, 2].map((layer) => (
                <CardBack key={layer} className="ritual-pile-card" style={{ transform: `translate(${layer * 1.4}px, ${-layer * 1.6}px)` }} />
              ))}
              {phase === "pick" && <span className="ritual-pile-name">{PACKET_NAME[index].replace(" packet", "")}</span>}
            </span>
          );
          if (!live) {
            return (
              <div key={index} className={`ritual-body ${dim ? "is-dim" : ""}`} style={style}>
                {pile}
              </div>
            );
          }
          return (
            <button
              key={index}
              type="button"
              className={`ritual-body ritual-packet ${hover === index ? "is-raised" : ""}`}
              style={style}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => pickPacket(index)}
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover((current) => (current === index ? null : current))}
              onFocus={() => setHover(index)}
              onBlur={() => setHover((current) => (current === index ? null : current))}
              aria-label={PACKET_NAME[index]}
            >
              {pile}
            </button>
          );
        })}
        {phase === "cut" && (
          <svg className="ritual-slashes" aria-hidden="true">
            <line className="ritual-guide" x1="14%" y1="50%" x2="86%" y2="50%" />
            {sortedCuts.map((y, index) => (
              <line key={index} x1="10%" y1={y} x2="90%" y2={y} />
            ))}
          </svg>
        )}
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}

function place(target: Target): string {
  return `translate(${target.x}px, ${target.y}px) translate(-50%, -50%) rotate(${target.angle ?? 0}rad)`;
}

function washTargets(pointer: Vec | null, width: number, height: number, progress: number): Target[] {
  const cx = width / 2;
  const cy = height / 2;
  const aim = pointer ? Math.atan2(pointer.y - cy, pointer.x - cx) : -Math.PI / 2;
  const radius = pointer ? 22 + progress * 54 : 1.5;
  return Array.from({ length: CARD_COUNT }, (_, index) => {
    const fan = pointer ? (index - (CARD_COUNT - 1) / 2) * 0.28 : (index - 3) * 0.02;
    const ang = pointer ? aim + fan : fan;
    return {
      x: cx + Math.cos(ang) * radius + index * 0.35,
      y: cy + Math.sin(ang) * radius * 0.78 - index * 0.55,
      angle: fan,
    };
  });
}

function packetTargets(width: number, height: number, splits: number, hover: number | null, chosen: number | null): Target[] {
  const cx = width / 2;
  const cy = height / 2;
  const spread = Math.min(width * 0.3, 168);
  const stacked: Target[] = [
    { x: cx - 1, y: cy - 2, angle: -0.04 },
    { x: cx + 2, y: cy, angle: 0 },
    { x: cx + 5, y: cy + 2, angle: 0.04 },
  ];
  const free: Target[] = [
    { x: cx - spread, y: cy, angle: -0.06 },
    { x: cx + spread, y: cy, angle: 0.06 },
    { x: cx, y: cy, angle: 0 },
  ];
  const targets = stacked.map((slot, index) => {
    if (splits >= 1 && index === 0) return { ...free[0] };
    if (splits >= 2 && index === 1) return { ...free[1] };
    if (splits >= 2 && index === 2) return { ...free[2] };
    return { ...slot };
  });
  if (chosen !== null) {
    return targets.map((slot, index) => (
      index === chosen
        ? { x: cx, y: cy - 28, angle: 0 }
        : { x: slot.x, y: slot.y + 40, angle: slot.angle }
    ));
  }
  if (hover !== null && splits >= 2 && targets[hover]) {
    targets[hover] = { ...targets[hover], y: targets[hover].y - 26 };
  }
  return targets;
}
