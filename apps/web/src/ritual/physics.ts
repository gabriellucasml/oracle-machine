import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./useGestureRecorder";

export type Vec = { x: number; y: number };

export type Target = Vec & { angle?: number };

export type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  av: number;
};

const MAX_SPEED = 900;

export function bodyAt(x: number, y: number, angle = 0): Body {
  return { x, y, vx: 0, vy: 0, angle, av: 0 };
}

export function springToward(body: Body, target: Target, stiffness: number, damping: number, dt: number): void {
  const step = Math.min(Math.max(dt, 0), 0.05);
  body.vx += ((target.x - body.x) * stiffness - body.vx * damping) * step;
  body.vy += ((target.y - body.y) * stiffness - body.vy * damping) * step;
  if (target.angle !== undefined) {
    let delta = target.angle - body.angle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    body.av += (delta * stiffness - body.av * damping) * step;
  }
}

export function pushFromPoint(body: Body, point: Vec, radius: number, strength: number, dt: number): void {
  const dx = body.x - point.x;
  const dy = body.y - point.y;
  const dist = Math.hypot(dx, dy);
  if (dist > radius || dist < 0.001) return;
  const falloff = 1 - dist / radius;
  const step = Math.min(Math.max(dt, 0), 0.05);
  body.vx += (dx / dist) * strength * falloff * step;
  body.vy += (dy / dist) * strength * falloff * step;
}

export function swirlAround(body: Body, origin: Vec, spin: number, dt: number): void {
  const dx = body.x - origin.x;
  const dy = body.y - origin.y;
  const step = Math.min(Math.max(dt, 0), 0.05);
  body.vx += -dy * spin * step;
  body.vy += dx * spin * step;
  body.av += spin * 0.15 * step;
}

export function step(bodies: Body[], dt: number): void {
  const capped = Math.min(Math.max(dt, 0), 0.05);
  for (const body of bodies) {
    const speed = Math.hypot(body.vx, body.vy);
    if (speed > MAX_SPEED) {
      body.vx = (body.vx / speed) * MAX_SPEED;
      body.vy = (body.vy / speed) * MAX_SPEED;
    }
    body.av = Math.max(-12, Math.min(12, body.av));
    body.x += body.vx * capped;
    body.y += body.vy * capped;
    body.angle += body.av * capped;
  }
}

export function usePhysics(count: number) {
  const bodiesRef = useRef<Body[]>([]);
  const tickRef = useRef<(bodies: Body[], dt: number) => void>(() => {});
  const [frame, setFrame] = useState(0);
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useLayoutEffect(() => {
    const next: Body[] = [];
    for (let index = 0; index < count; index += 1) {
      next.push(bodiesRef.current[index] ?? bodyAt(0, 0));
    }
    bodiesRef.current = next;
  }, [count]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      tickRef.current(bodiesRef.current, dt);
      step(bodiesRef.current, dt);
      setFrame((value) => (value + 1) % 1_000_000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  return { bodiesRef, frame, tickRef, reduced };
}
