import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RitualSample } from "../types";
import { bodyAt, springToward, usePhysics, type Target, type Vec } from "./physics";
import { RitualShell } from "./RitualShell";
import { useGestureRecorder } from "./useGestureRecorder";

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
  const [spread, setSpread] = useState(0);
  const activeRef = useRef(false);
  const [trail, setTrail] = useState<Vec[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [placed, setPlaced] = useState(0);
  const [seed, setSeed] = useState(0);
  const strokeStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const partingRef = useRef(0.5);
  const spreadRef = useRef(0);
  const rejoin = useRef<number | null>(null);
  const seedKey = useRef("");
  const physics = usePhysics(STALKS);

  partingRef.current = parting;
  spreadRef.current = spread;

  physics.tickRef.current = (bodies, dt) => {
    const el = field.current;
    if (!el) return;
    const targets = stalkTargets(el.clientWidth, el.clientHeight, partingRef.current, spreadRef.current);
    bodies.forEach((body, index) => {
      const target = targets[index];
      if (!target) return;
      springToward(body, target, 78, 14, dt);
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
    const targets = stalkTargets(box.w, box.h, 0.5, 0);
    physics.bodiesRef.current.forEach((body, index) => {
      const target = targets[index];
      if (!target) return;
      Object.assign(body, bodyAt(target.x, target.y, target.angle ?? 0));
    });
    setPlaced((value) => value + 1);
  }, [seed, box.w, box.h, physics.bodiesRef]);

  useEffect(() => () => {
    if (rejoin.current !== null) window.clearTimeout(rejoin.current);
  }, []);

  function clearRejoin() {
    if (rejoin.current !== null) window.clearTimeout(rejoin.current);
    rejoin.current = null;
  }

  function gather() {
    partingRef.current = 0.5;
    spreadRef.current = 0;
    setParting(0.5);
    setSpread(0);
  }

  function holdOpen(next: number, ratio: number) {
    const width = field.current?.clientWidth ?? 1;
    const gap = Math.min(width * 0.18, 96);
    partingRef.current = ratio;
    spreadRef.current = gap;
    setParting(ratio);
    setSpread(gap);
    setSplits(next);
    if (next >= 3) {
      const { samples, clientEntropy } = recorder.snapshot("cut");
      onCut(samples, clientEntropy);
      return;
    }
    clearRejoin();
    rejoin.current = window.setTimeout(gather, physics.reduced ? 0 : 550);
  }

  function reset() {
    clearRejoin();
    recorder.clear();
    setSplits(0);
    activeRef.current = false;
    setTrail([]);
    strokeStart.current = null;
    gather();
    setSeed((value) => value + 1);
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (busy || splits >= 3) return;
    clearRejoin();
    gather();
    const result = recorder.beginStroke(event, "part");
    if (!result?.point) return;
    strokeStart.current = { ...result.point, t: result.t };
    activeRef.current = true;
    setTrail([result.point]);
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (!activeRef.current || !strokeStart.current) return;
    const result = recorder.moveStroke(event, "part");
    if (!result?.point) return;
    const width = field.current?.clientWidth ?? 1;
    const dx = Math.abs(result.point.x - strokeStart.current.x);
    const nextParting = Math.max(0.2, Math.min(0.8, result.point.x / width));
    const nextSpread = Math.max(0, Math.min(width * 0.2, dx * 0.65));
    partingRef.current = nextParting;
    spreadRef.current = nextSpread;
    setParting(nextParting);
    setSpread(nextSpread);
    setTrail((current) => [...current.slice(-80), result.point!]);
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    if (!activeRef.current || !strokeStart.current) {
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
      holdOpen(splits + 1, ratio);
    } else {
      gather();
    }
    activeRef.current = false;
    setTrail([]);
    strokeStart.current = null;
    recorder.endStroke();
  }

  function keyAdvance(event: React.KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (busy || splits >= 3) return;
    clearRejoin();
    const ratio = 0.35 + splits * 0.12;
    recorder.record("split", undefined, true);
    recorder.push({ type: "ratio", t: performance.now(), x: ratio, y: splits + 1 });
    holdOpen(splits + 1, ratio);
  }

  const step = `${Math.min(splits + 1, 3)} · Part`;
  const status = splits >= 3 ? "Casting the lines." : "Draw a horizontal parting through the bundle.";
  const targets = stalkTargets(box.w, box.h, parting, spread);
  const path = trail.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");

  function pose(index: number): Target {
    const body = physics.bodiesRef.current[index];
    if (!physics.reduced && body && placed > 0) return body;
    return targets[index] ?? { x: box.w / 2, y: box.h / 2, angle: 0 };
  }

  return (
    <RitualShell
      title="Three partings"
      body="Forty-nine stalks stand under one witness. Draw three horizontal strokes through the bundle. The partings seed the mix. The yarrow weights stay one, three, five, and seven in sixteen."
      status={status}
      onReset={reset}
      busy={busy}
    >
      <div
        className="field ritual-stage ritual-yarrow"
        ref={field}
        onPointerDown={(event) => {
          event.preventDefault();
          down(event);
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          activeRef.current = false;
          setTrail([]);
          gather();
          recorder.endStroke();
        }}
        onKeyDown={keyAdvance}
        tabIndex={0}
        role="application"
        aria-label={`${step}. ${status}`}
      >
        <p className="ritual-step eyebrow" aria-hidden="true">{step}</p>
        <div className="ritual-witness" aria-hidden="true" />
        <svg className="ritual-slashes" aria-hidden="true">
          <line className="ritual-guide" x1="14%" y1="54%" x2="86%" y2="54%" />
        </svg>
        {trail.length > 1 && (
          <svg className="trail" aria-hidden="true">
            <path d={path} />
          </svg>
        )}
        {box.w > 0 && Array.from({ length: STALKS }, (_, index) => {
          const at = pose(index);
          return <i key={index} className="ritual-stalk" style={{ transform: place(at) }} />;
        })}
      </div>
      {busy && <p className="quiet">Casting</p>}
    </RitualShell>
  );
}

function place(target: Target): string {
  return `translate(${target.x}px, ${target.y}px) translate(-50%, -50%) rotate(${target.angle ?? 0}rad)`;
}

function stalkTargets(width: number, height: number, parting: number, spread: number): Target[] {
  const cx = width / 2;
  const cy = height * 0.54;
  const leftCount = Math.round(STALKS * parting);
  const gathered = spread < 8;
  const bundle = Math.min(width * 0.46, STALKS * 3.4);
  return Array.from({ length: STALKS }, (_, index) => {
    if (gathered) {
      return {
        x: cx + (index - (STALKS - 1) / 2) * (bundle / STALKS),
        y: cy,
        angle: (index % 2 === 0 ? -1 : 1) * 0.012,
      };
    }
    const left = index < leftCount;
    const groupIndex = left ? index : index - leftCount;
    const groupSize = left ? leftCount : STALKS - leftCount;
    const span = Math.min(width * 0.3, Math.max(groupSize - 1, 1) * 3.2);
    const local = groupSize <= 1 ? 0 : (groupIndex / (groupSize - 1) - 0.5) * span;
    return {
      x: (left ? cx - spread : cx + spread) + local,
      y: cy,
      angle: (left ? -1 : 1) * 0.03,
    };
  });
}
