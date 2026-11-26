import type { Snap } from "../types";

function textOf(meta: Record<string, unknown>, key: string): string {
  const value = meta[key];
  return typeof value === "string" ? value : "";
}

function SuitMark({ suit }: { suit: string }) {
  if (suit === "cups") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 5h12l-1.2 6.2a4.8 4.8 0 0 1-9.6 0L6 5z" />
        <path d="M12 15.5V19M9 20.5h6" />
      </svg>
    );
  }
  if (suit === "swords") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v14" />
        <path d="M8 8h8" />
        <path d="M12 17l-3 4h6l-3-4z" />
      </svg>
    );
  }
  if (suit === "pentacles") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v18" />
      <path d="M9 7c2 1.2 4 1.2 6 0M9 12c2 1.2 4 1.2 6 0" />
    </svg>
  );
}

function slots(count: number): { x: number; y: number; turn: boolean }[] {
  const up = (x: number, y: number) => ({ x, y, turn: false });
  const down = (x: number, y: number) => ({ x, y, turn: true });
  switch (count) {
    case 1:
      return [up(50, 50)];
    case 2:
      return [up(50, 22), down(50, 78)];
    case 3:
      return [up(50, 20), up(50, 50), down(50, 80)];
    case 4:
      return [up(32, 22), up(68, 22), down(32, 78), down(68, 78)];
    case 5:
      return [up(32, 22), up(68, 22), up(50, 50), down(32, 78), down(68, 78)];
    case 6:
      return [up(32, 20), up(68, 20), up(32, 50), up(68, 50), down(32, 80), down(68, 80)];
    case 7:
      return [up(32, 18), up(68, 18), up(50, 34), up(32, 50), up(68, 50), down(32, 80), down(68, 80)];
    case 8:
      return [up(32, 16), up(68, 16), up(32, 36), up(68, 36), down(32, 64), down(68, 64), down(32, 84), down(68, 84)];
    case 9:
      return [up(28, 20), up(50, 20), up(72, 20), up(28, 50), up(50, 50), up(72, 50), down(28, 80), down(50, 80), down(72, 80)];
    default:
      return [up(32, 14), up(68, 14), up(50, 28), up(32, 42), up(68, 42), down(32, 58), down(68, 58), down(50, 72), down(32, 86), down(68, 86)];
  }
}

function rankCount(rank: string): number {
  if (rank === "ace") return 1;
  const value = Number(rank);
  return Number.isInteger(value) ? value : 0;
}

export function Face({ object, presentation, reversed = false }: { object: Snap; presentation: string; reversed?: boolean }) {
  const image = object.assets.imageUrl;
  if (presentation === "image" && image) {
    return (
      <div className={`face plain ${reversed ? "is-reversed" : ""}`}>
        <img src={image} alt="" />
        <strong>{object.name}</strong>
      </div>
    );
  }
  if (image) {
    return (
      <div className={`face picture ${reversed ? "is-reversed" : ""}`}>
        <img src={image} alt={object.name} />
      </div>
    );
  }
  if (presentation === "tarot" || textOf(object.meta, "arcana")) {
    return <TarotFace object={object} reversed={reversed} />;
  }
  if (presentation === "lenormand" || textOf(object.meta, "glyph")) {
    return <LenormandFace object={object} />;
  }
  if (presentation === "hexagram" || textOf(object.meta, "glyph")) {
    return <HexagramFace bits={textOf(object.meta, "bits")} name={object.name} glyph={textOf(object.meta, "glyph")} />;
  }
  return (
    <div className={`face plain ${reversed ? "is-reversed" : ""}`}>
      <strong>{object.name}</strong>
      {object.keywords.length > 0 && <em>{object.keywords.join(" · ")}</em>}
    </div>
  );
}

function TarotFace({ object, reversed }: { object: Snap; reversed: boolean }) {
  const arcana = textOf(object.meta, "arcana");
  const suit = textOf(object.meta, "suit");
  const rank = textOf(object.meta, "rank");
  const numeral = textOf(object.meta, "numeral");
  const count = rankCount(rank);
  return (
    <div className={`face tarot suit-${suit || "major"} ${reversed ? "is-reversed" : ""}`}>
      <header>
        <span>{arcana === "major" ? numeral : rank === "ace" ? "A" : rank}</span>
        {suit && <i className="mini"><SuitMark suit={suit} /></i>}
      </header>
      <div className="pips">
        {arcana === "major" ? (
          <b className="numeral">{numeral}</b>
        ) : count > 0 ? (
          slots(count).map((slot, index) => (
            <i key={index} style={{ left: `${slot.x}%`, top: `${slot.y}%`, transform: `translate(-50%, -50%) rotate(${slot.turn ? 180 : 0}deg)` }}>
              <SuitMark suit={suit} />
            </i>
          ))
        ) : (
          <b className="court">{rank === "knight" ? "Kn" : rank.slice(0, 1).toUpperCase()}</b>
        )}
      </div>
      <footer>{object.name}</footer>
    </div>
  );
}

function LenormandFace({ object }: { object: Snap }) {
  const number = object.rank;
  const inset = textOf(object.meta, "inset");
  const glyph = textOf(object.meta, "glyph");
  return (
    <div className="face lenormand">
      <header>
        <span>{number}</span>
        <span>{inset}</span>
      </header>
      <div className="glyph">
        <Glyph name={glyph} />
      </div>
      <footer>{object.name}</footer>
    </div>
  );
}

export function HexagramFace({
  bits,
  changing,
  name,
  glyph,
}: {
  bits: string;
  changing?: boolean[];
  name?: string;
  glyph?: string;
}) {
  const visual = bits.split("").map((bit, index) => ({ bit, index })).reverse();
  return (
    <figure className="hexagram">
      {glyph && <div className="hex-glyph">{glyph}</div>}
      <div className="lines" aria-hidden="true">
        {visual.map((line) => (
          <i key={line.index} className={`${line.bit === "1" ? "yang" : "yin"} ${changing?.[line.index] ? "changing" : ""}`}>
            {line.bit === "1" ? <span /> : (<><span /><span /></>)}
          </i>
        ))}
      </div>
      {name && <figcaption>{name}</figcaption>}
    </figure>
  );
}

export function OduFace({ right, left }: { right: string; left: string }) {
  return (
    <figure className="odu-face">
      <Column bits={left} label="Left" />
      <Column bits={right} label="Right · first" />
    </figure>
  );
}

function Column({ bits, label }: { bits: string; label: string }) {
  return (
    <div className="odu-col">
      {bits.split("").map((bit, index) => (
        <i key={index} className={bit === "1" ? "single" : "double"} aria-hidden="true">
          <span />
          {bit === "0" && <span />}
        </i>
      ))}
      <small>{label}</small>
    </div>
  );
}

function Glyph({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {name === "rider" && <path {...common} d="M8 32h20l8-8M14 32l4-10h8l4 10M18 22a4 4 0 1 1 8 0" />}
      {name === "clover" && <g {...common}><circle cx="24" cy="16" r="5" /><circle cx="16" cy="26" r="5" /><circle cx="32" cy="26" r="5" /><path d="M24 30v10" /></g>}
      {name === "ship" && <path {...common} d="M6 30h36l-4 8H10zM24 30V10l12 12" />}
      {name === "house" && <path {...common} d="M8 22 L24 8l16 14v18H8zM20 40V28h8v12" />}
      {name === "tree" && <path {...common} d="M24 44V26M14 26c0-10 6-16 10-16s10 6 10 16z" />}
      {name === "clouds" && <path {...common} d="M14 30h20a6 6 0 0 0 0-12 8 8 0 0 0-15-2 6 6 0 0 0-5 14z" />}
      {name === "snake" && <path {...common} d="M10 16c8 0 8 8 16 8s8-8 12-8M10 28c8 0 8 8 16 8s8-8 12-8" />}
      {name === "coffin" && <path {...common} d="M14 10h20l4 8v22H10V18z" />}
      {name === "bouquet" && <g {...common}><circle cx="24" cy="16" r="4" /><circle cx="16" cy="22" r="4" /><circle cx="32" cy="22" r="4" /><path d="M24 24v16" /></g>}
      {name === "scythe" && <path {...common} d="M10 38L34 14M34 14c6 2 8 8 4 12" />}
      {name === "whip" && <path {...common} d="M16 8v32M32 8v32M16 20c8 6 8 6 16 0" />}
      {name === "birds" && <path {...common} d="M8 22c6-8 10-8 16 0M24 22c6-8 10-8 16 0M12 34c4-5 8-5 12 0M24 34c4-5 8-5 12 0" />}
      {name === "child" && <g {...common}><circle cx="24" cy="16" r="6" /><path d="M24 22v14M16 30h16" /></g>}
      {name === "fox" && <path {...common} d="M8 34 L18 14l6 8 6-8 10 20z" />}
      {name === "bear" && <g {...common}><circle cx="24" cy="26" r="12" /><circle cx="14" cy="14" r="4" /><circle cx="34" cy="14" r="4" /></g>}
      {name === "stars" && <path {...common} d="M24 6l3 10h10l-8 6 3 10-8-6-8 6 3-10-8-6h10z" />}
      {name === "stork" && <path {...common} d="M18 40V24M30 40V24M14 24h20l6-10H20M10 14h12" />}
      {name === "dog" && <path {...common} d="M10 34v-8l8-8 6 4 8-6 6 8v10zM16 18l2-6" />}
      {name === "tower" && <path {...common} d="M16 40V12h16v28M16 12l8-6 8 6M22 22h4M22 30h4" />}
      {name === "garden" && <g {...common}><rect x="8" y="8" width="32" height="32" rx="2" /><path d="M8 24h32M24 8v32" /></g>}
      {name === "mountain" && <path {...common} d="M6 40 L20 12l8 12 4-6 10 22z" />}
      {name === "crossroads" && <path {...common} d="M8 8l32 32M40 8L8 40M24 4v40M4 24h40" />}
      {name === "mice" && <g {...common}><circle cx="14" cy="28" r="5" /><circle cx="26" cy="22" r="5" /><circle cx="36" cy="30" r="4" /></g>}
      {name === "heart" && <path {...common} d="M24 40s-14-8-14-18a8 8 0 0 1 14-4 8 8 0 0 1 14 4c0 10-14 18-14 18z" />}
      {name === "ring" && <circle {...common} cx="24" cy="24" r="12" />}
      {name === "book" && <path {...common} d="M10 10h20a8 8 0 0 1 8 8v20H18a8 8 0 0 0-8 8zM10 10v28" />}
      {name === "letter" && <path {...common} d="M8 12h32v24H8zM8 12l16 14L40 12" />}
      {name === "man" && <g {...common}><circle cx="24" cy="12" r="5" /><path d="M24 17v14M16 24h16M24 31l-6 11M24 31l6 11" /></g>}
      {name === "woman" && <g {...common}><circle cx="24" cy="12" r="5" /><path d="M24 17l-8 22h16L24 17z" /></g>}
      {name === "lily" && <path {...common} d="M24 42V24M24 24c-8-2-12-10-8-16 6 4 8 8 8 16zM24 24c8-2 12-10 8-16-6 4-8 8-8 16z" />}
      {name === "sun" && <g {...common}><circle cx="24" cy="24" r="8" /><path d="M24 4v6M24 38v6M4 24h6M38 24h6M8 8l4 4M36 36l4 4M40 8l-4 4M12 36l-4 4" /></g>}
      {name === "moon" && <path {...common} d="M30 8a14 14 0 1 0 0 32 12 12 0 0 1 0-32z" />}
      {name === "key" && <g {...common}><circle cx="16" cy="18" r="7" /><path d="M22 22l16 16M32 32l6-2M36 38l6-2" /></g>}
      {name === "fish" && <path {...common} d="M6 24c8-10 20-10 28 0-8 10-20 10-28 0zM34 24l8-8v16z" />}
      {name === "anchor" && <path {...common} d="M24 6v30M24 14a6 6 0 1 0-12 0M12 36c4 6 20 6 24 0" />}
      {name === "cross" && <path {...common} d="M24 6v36M10 16h28" />}
    </svg>
  );
}
