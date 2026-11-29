import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { IChingLoader } from "./IChingLoader";
import { IfaLoader } from "./IfaLoader";
import { LenormandLoader } from "./LenormandLoader";
import { TarotLoader } from "./TarotLoader";

export const READING_LINES = [
  "Drawing the connections",
  "Reading the symbols",
  "Staying with the cast",
  "Listening for the line",
  "Writing the reading",
] as const;

export const MODEL_LINES = [
  "Waking the model",
  "Drawing the connections",
  "Reading the symbols",
] as const;

const TRADITION_LABEL: Record<string, string> = {
  iching: "Consulting the oracle",
  ifa: "Reading the marks",
  tarot: "Shuffling the arcana",
  lenormand: "Opening the cards",
};

export function OracleLoader({
  tradition,
  label,
  lines,
}: {
  tradition?: string;
  label?: string;
  lines?: readonly string[];
}) {
  const sequence = useMemo(
    () => (lines && lines.length > 0 ? lines : [label ?? TRADITION_LABEL[tradition ?? ""] ?? "The cartomant is reading"]),
    [lines, label, tradition],
  );
  const line = useCycling(sequence);
  const mark = tradition === "iching" ? <IChingLoader label={line} />
    : tradition === "ifa" ? <IfaLoader label={line} />
    : tradition === "tarot" ? <TarotLoader label={line} />
    : tradition === "lenormand" ? <LenormandLoader label={line} />
    : <MeridianLoader label={line} />;
  return <LoaderFrame>{mark}</LoaderFrame>;
}

function LoaderFrame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div className="loader-frame" ref={ref}>
      {children}
    </div>
  );
}

function MeridianLoader({ label }: { label: string }) {
  return (
    <div className="oracle-loader" role="status" aria-live="polite">
      <svg className="ol-iching" viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="60" cy="60" r="54" strokeWidth="0.9" strokeOpacity="0.28" strokeDasharray="2 4" />
        <circle className="ol-meridian" cx="60" cy="60" r="34" strokeWidth="1" strokeOpacity="0.7" strokeDasharray="1.5 4.5" />
      </svg>
      <span className="oracle-loader__label">{label}</span>
    </div>
  );
}

function useCycling(lines: readonly string[]): string {
  const [index, setIndex] = useState(0);
  const key = lines.join("\u0000");
  useEffect(() => {
    setIndex(0);
    if (lines.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const count = lines.length;
    const id = window.setInterval(() => setIndex((current) => (current + 1) % count), 3200);
    return () => window.clearInterval(id);
  }, [key, lines]);
  return lines[Math.min(index, lines.length - 1)] ?? "";
}
