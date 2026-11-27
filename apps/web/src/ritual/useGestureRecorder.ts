import { useCallback, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { RitualSample } from "../types";

export const SAMPLE_CAP = 128;
export const SAMPLE_MIN = 8;
const THROTTLE_MS = 16;

export function browserEntropy(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useGestureRecorder(fieldRef: RefObject<HTMLElement | null>) {
  const [samples, setSamples] = useState<RitualSample[]>([]);
  const samplesRef = useRef<RitualSample[]>([]);
  const drawing = useRef(false);
  const last = useRef(0);
  const salt = useRef(browserEntropy());

  const push = useCallback((sample: RitualSample) => {
    const current = samplesRef.current;
    if (current.length >= SAMPLE_CAP) return;
    const next = [...current, sample];
    samplesRef.current = next;
    setSamples(next);
  }, []);

  const clear = useCallback(() => {
    samplesRef.current = [];
    setSamples([]);
    drawing.current = false;
    last.current = 0;
    salt.current = browserEntropy();
  }, []);

  const pointOf = useCallback(
    (event: { clientX: number; clientY: number }) => {
      const rect = fieldRef.current?.getBoundingClientRect();
      if (!rect) return { x: event.clientX, y: event.clientY };
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    },
    [fieldRef],
  );

  const record = useCallback(
    (type: string, event?: { clientX: number; clientY: number }, force = false) => {
      const now = performance.now();
      const streaming = type === "move" || type === "wash" || type === "slash" || type === "sweep" || type === "rattle" || type === "part" || type === "drag";
      if (streaming && !force) {
        if (now - last.current < THROTTLE_MS) return null;
        last.current = now;
      }
      const point = event ? pointOf(event) : undefined;
      const sample: RitualSample = point
        ? { type, t: now, x: point.x, y: point.y }
        : { type, t: now };
      push(sample);
      return { sample, point, t: now };
    },
    [pointOf, push],
  );

  const beginStroke = useCallback(
    (event: ReactPointerEvent<HTMLElement>, type = "press") => {
      drawing.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      return record(type, event, true);
    },
    [record],
  );

  const moveStroke = useCallback(
    (event: ReactPointerEvent<HTMLElement>, type = "move") => {
      if (!drawing.current) return null;
      return record(type, event);
    },
    [record],
  );

  const endStroke = useCallback(() => {
    drawing.current = false;
  }, []);

  const snapshot = useCallback((finalType = "cut") => {
    const final: RitualSample = { type: finalType, t: performance.now() };
    let body = samplesRef.current.length >= SAMPLE_CAP
      ? samplesRef.current
      : [...samplesRef.current, final];
    if (body.length < SAMPLE_MIN) {
      body = [...body];
      while (body.length < SAMPLE_MIN) {
        body.push({ type: "pad", t: performance.now() + body.length * 0.001 });
      }
    }
    if (body.length > SAMPLE_CAP) body = body.slice(0, SAMPLE_CAP);
    return { samples: body, clientEntropy: salt.current };
  }, []);

  return {
    samples,
    sampleCount: samples.length,
    drawing,
    salt,
    push,
    clear,
    record,
    beginStroke,
    moveStroke,
    endStroke,
    pointOf,
    snapshot,
  };
}
