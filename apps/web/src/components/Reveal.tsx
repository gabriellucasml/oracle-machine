import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { Draw, Interpretation, Reading } from "../types";
import { Face, HexagramFace, OduFace } from "./Faces";
import { MethodIcon } from "./MethodIcon";

function receiptLine(reading: Reading): string {
  const remote = {
    atmospheric: "atmospheric noise",
    custom: "custom entropy source",
    unavailable: "atmospheric source unreachable",
    off: "atmospheric source off",
  }[reading.receipt.remote];
  const hardware = reading.receipt.hardware === "os+browser" ? "operating system and browser" : "operating system";
  return `${remote} · ${hardware} · ${reading.receipt.ritualSamples} gesture samples · ${reading.receipt.rejected} rejected · ${reading.receipt.fingerprint}`;
}

export function Reveal({ reading, fresh }: { reading: Reading; fresh?: boolean }) {
  const deck = reading.figure?.kind !== "hexagram" && reading.figure?.kind !== "odu";
  const [turned, setTurned] = useState<number[]>(() => (fresh && deck ? [] : reading.draws.map((_, index) => index)));
  const [focus, setFocus] = useState(0);
  const [interpretation, setInterpretation] = useState<Interpretation | null>(reading.interpretation);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const allTurned = !deck || turned.length >= reading.draws.length;

  async function ask(force = false) {
    setPending(true);
    setError("");
    try {
      const result = await api.interpret(reading.id, force);
      setInterpretation(result.interpretation);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The reading could not be written.");
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    if (allTurned && !interpretation && !pending) void ask(false);
    // The first completed reveal writes the reading once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allTurned, reading.id]);

  function turn(index: number) {
    setFocus(index);
    setTurned((current) => (current.includes(index) ? current : [...current, index]));
  }

  const focused = reading.draws[focus];

  return (
    <div className="reveal">
      <div className="page-mark" aria-hidden="true">
        <MethodIcon tradition={reading.method.tradition} />
      </div>
      <header className="reveal-head">
        <p className="eyebrow">{reading.method.name}</p>
        <h2>{reading.question || reading.spread.name}</h2>
        <p className="quiet">{reading.spread.name}</p>
      </header>
      <div className="reveal-grid">
        <div className={`table deck-${reading.method.presentation}`}>
          {reading.figure?.kind === "hexagram" ? (
            <HexagramReading reading={reading} />
          ) : reading.figure?.kind === "odu" ? (
            <OduReading reading={reading} />
          ) : (
            <CardTable
              reading={reading}
              turned={turned}
              focus={focus}
              onTurn={turn}
            />
          )}
        </div>
        <aside className="reading-panel">
          {!allTurned && <p>Turn the cards when you are ready. The reading is written after the last one.</p>}
          {pending && <p>The cartomant is reading.</p>}
          {error && <p className="error">{error}</p>}
          {interpretation && (
            <>
              {interpretation.note && <p className="note">{interpretation.note}</p>}
              <div className="prose">
                {interpretation.text.split(/\n\n+/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              {reading.llmEnabled && (
                <button type="button" className="ghost" onClick={() => void ask(true)} disabled={pending}>
                  Ask again
                </button>
              )}
            </>
          )}
          {interpretation?.source === "llm" && focused && (
            <div className="book">
              <p className="eyebrow">From the book</p>
              <h3>{focused.object.name}{focused.orientation === "reversed" ? ", reversed" : ""}</h3>
              <p>{focused.orientation === "reversed" && focused.object.reversedText ? focused.object.reversedText : focused.object.text}</p>
            </div>
          )}
          <p className="receipt">{receiptLine(reading)}</p>
          <Link to={`/cast/${reading.method.slug}`}>Cast again</Link>
        </aside>
      </div>
    </div>
  );
}

function CardTable({
  reading,
  turned,
  focus,
  onTurn,
}: {
  reading: Reading;
  turned: number[];
  focus: number;
  onTurn: (index: number) => void;
}) {
  if (reading.spread.id === "celtic-cross" && reading.draws.length === 10) {
    return (
      <div className="celtic">
        <div className="celtic-board">
          <CardSlot draw={reading.draws[4]!} index={4} turned={turned.includes(4)} active={focus === 4} presentation={reading.method.presentation} onTurn={onTurn} className="c-crown" />
          <CardSlot draw={reading.draws[3]!} index={3} turned={turned.includes(3)} active={focus === 3} presentation={reading.method.presentation} onTurn={onTurn} className="c-past" />
          <div className="c-center">
            <CardSlot draw={reading.draws[0]!} index={0} turned={turned.includes(0)} active={focus === 0} presentation={reading.method.presentation} onTurn={onTurn} />
            <CardSlot draw={reading.draws[1]!} index={1} turned={turned.includes(1)} active={focus === 1} presentation={reading.method.presentation} onTurn={onTurn} className="crossing" />
          </div>
          <CardSlot draw={reading.draws[5]!} index={5} turned={turned.includes(5)} active={focus === 5} presentation={reading.method.presentation} onTurn={onTurn} className="c-near" />
          <CardSlot draw={reading.draws[2]!} index={2} turned={turned.includes(2)} active={focus === 2} presentation={reading.method.presentation} onTurn={onTurn} className="c-root" />
        </div>
        <div className="celtic-staff">
          {[6, 7, 8, 9].map((index) => (
            <CardSlot
              key={index}
              draw={reading.draws[index]!}
              index={index}
              turned={turned.includes(index)}
              active={focus === index}
              presentation={reading.method.presentation}
              onTurn={onTurn}
            />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={`spread spread-${reading.spread.id}`}>
      {reading.draws.map((draw, index) => (
        <CardSlot
          key={`${draw.object.key}-${index}`}
          draw={draw}
          index={index}
          turned={turned.includes(index)}
          active={focus === index}
          presentation={reading.method.presentation}
          onTurn={onTurn}
        />
      ))}
    </div>
  );
}

function CardSlot({
  draw,
  index,
  turned,
  active,
  presentation,
  onTurn,
  className = "",
}: {
  draw: Draw;
  index: number;
  turned: boolean;
  active: boolean;
  presentation: Reading["method"]["presentation"];
  onTurn: (index: number) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`ocard ${turned ? "turned" : ""} ${active ? "active" : ""} ${className}`}
      aria-label={turned ? `${draw.object.name}${draw.orientation === "reversed" ? ", reversed" : ""}. ${draw.position.name}` : `Face down. ${draw.position.name}`}
      onClick={() => onTurn(index)}
    >
      <span className="ocard-inner">
        <span className="ocard-back" aria-hidden="true"><i /><b>Oracle</b></span>
        <span className="ocard-face" aria-hidden="true">
          <Face object={draw.object} presentation={presentation} reversed={draw.orientation === "reversed"} />
        </span>
      </span>
      <span className="pos">{draw.position.name}</span>
    </button>
  );
}

function HexagramReading({ reading }: { reading: Reading }) {
  if (reading.figure?.kind !== "hexagram") return null;
  const figure = reading.figure;
  const bits = figure.lines.map((line) => String(line.bit)).join("");
  const changing = figure.lines.map((line) => line.changing);
  const relatingBits = figure.relating ? String(figure.relating.meta.bits ?? "") : "";
  return (
    <div className="figure-row">
      <HexagramFace bits={bits} changing={changing} name={figure.primary.name} glyph={String(figure.primary.meta.glyph ?? "")} />
      <ol className="line-list">
        {[...figure.lines].reverse().map((line) => (
          <li key={line.position} className={line.changing ? "changing" : ""}>
            Line {line.position + 1} · {line.name}
          </li>
        ))}
      </ol>
      {figure.relating && relatingBits && (
        <HexagramFace bits={relatingBits} name={`Relating · ${figure.relating.name}`} glyph={String(figure.relating.meta.glyph ?? "")} />
      )}
    </div>
  );
}

function OduReading({ reading }: { reading: Reading }) {
  if (reading.figure?.kind !== "odu") return null;
  const figure = reading.figure;
  return (
    <div className="figure-row odu-row">
      <OduFace right={String(figure.right.meta.bits ?? "")} left={String(figure.left.meta.bits ?? "")} />
      <div>
        <h3>{figure.compound.name}</h3>
        <p>{figure.right.name} on the right, named first.</p>
        <p>{figure.left.name} on the left.</p>
      </div>
    </div>
  );
}
