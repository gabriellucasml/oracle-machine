import type { CSSProperties } from "react";

export function CardBack({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <span className={`ocard-back ritual-card-back ${className}`} style={style} aria-hidden="true">
      <i />
      <b>Oracle</b>
    </span>
  );
}
