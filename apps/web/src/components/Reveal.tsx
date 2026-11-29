import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { Draw, FollowUp, Interpretation, Reading, RitualSample } from "../types";
import { RitualField } from "./RitualField";
import { Face, HexagramFace, OduFace } from "./Faces";
import { OracleLoader, READING_LINES } from "./loaders/OracleLoader";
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

function isClarifier(draw: Draw): boolean {
  return draw.position.name === "Clarifier" || draw.position.name.startsWith("Clarifier ");
}

export function Reveal({ reading: initial, fresh }: { reading: Reading; fresh?: boolean }) {
  const [reading, setReading] = useState<Reading>({ ...initial, followUps: initial.followUps ?? [] });
  const deck = reading.figure?.kind !== "hexagram" && reading.figure?.kind !== "odu";
  const mainDraws = reading.draws.filter((draw) => !isClarifier(draw));
  const clarifiers = reading.draws.filter(isClarifier);
  const [turned, setTurned] = useState<number[]>(() => (fresh && deck ? [] : reading.draws.map((_, index) => index)));
  const [focus, setFocus] = useState(0);
  const [interpretation, setInterpretation] = useState<Interpretation | null>(reading.interpretation);
  const [followUps, setFollowUps] = useState<FollowUp[]>(reading.followUps ?? []);
  const [pending, setPending] = useState(false);
  const [followPending, setFollowPending] = useState(false);
  const [clarifyBusy, setClarifyBusy] = useState(false);
  const [askingClarify, setAskingClarify] = useState(false);
  const [followText, setFollowText] = useState("");
  const [error, setError] = useState("");

  const allTurned = !deck || turned.length >= reading.draws.length;
  const canClarify = reading.mechanic === "fisher-yates" && !reading.figure && allTurned;

  async function ask(force = false) {
    setPending(true);
    setError("");
    try {
      const result = await api.interpret(reading.id, force);
      setInterpretation(result.interpretation);
      if (force) setFollowUps([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The reading could not be written.");
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    if (allTurned && !interpretation && !pending) void ask(false);
    // The first completed reveal writes the reading once; a new clarifier clears it and writes again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allTurned, reading.id, reading.draws.length]);

  function turn(index: number) {
    setFocus(index);
    setTurned((current) => (current.includes(index) ? current : [...current, index]));
  }

  async function clarify(samples: RitualSample[], clientEntropy: string) {
    setClarifyBusy(true);
    setError("");
    try {
      const next = await api.clarify(reading.id, { count: 1, ritual: samples, clientEntropy });
      const start = reading.draws.length;
      setReading({ ...next, followUps: next.followUps ?? [] });
      setInterpretation(null);
      setFollowUps(next.followUps ?? []);
      setTurned((current) => [...current, ...next.draws.slice(start).map((_, index) => start + index)]);
      setFocus(next.draws.length - 1);
      setAskingClarify(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The clarifier could not be drawn.");
    } finally {
      setClarifyBusy(false);
    }
  }

  async function sendFollowUp(event: React.FormEvent) {
    event.preventDefault();
    const question = followText.trim();
    if (!question || followPending) return;
    setFollowPending(true);
    setError("");
    try {
      const result = await api.followUp(reading.id, question);
      setFollowUps(result.followUps);
      setFollowText("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The model could not answer.");
    } finally {
      setFollowPending(false);
    }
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
            <>
              <CardTable
                reading={reading}
                draws={mainDraws}
                indexOf={(draw) => reading.draws.indexOf(draw)}
                turned={turned}
                focus={focus}
                onTurn={turn}
              />
              {clarifiers.length > 0 && (
                <div className="clarifier-row">
                  <p className="eyebrow">Clarifiers</p>
                  <div className="spread spread-clarifiers">
                    {clarifiers.map((draw) => {
                      const index = reading.draws.indexOf(draw);
                      return (
                        <CardSlot
                          key={`${draw.object.key}-${index}`}
                          draw={draw}
                          index={index}
                          turned={turned.includes(index)}
                          active={focus === index}
                          presentation={reading.method.presentation}
                          onTurn={turn}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
          {canClarify && (
            <div className="clarify-panel">
              {askingClarify ? (
                <>
                  <RitualField
                    busy={clarifyBusy}
                    tradition={reading.method.tradition}
                    mechanic="fisher-yates"
                    pickCount={1}
                    onCut={(samples, entropy) => void clarify(samples, entropy)}
                  />
                  <button type="button" className="ghost" disabled={clarifyBusy} onClick={() => setAskingClarify(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" className="ghost" onClick={() => setAskingClarify(true)}>
                  Draw a clarifier
                </button>
              )}
            </div>
          )}
        </div>
        <aside className="reading-panel">
          {!allTurned && <p>Turn the cards when you are ready. The reading is written after the last one.</p>}
          {pending && <OracleLoader tradition={reading.method.tradition} lines={READING_LINES} />}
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
                <button type="button" className="ghost" onClick={() => void ask(true)} disabled={pending || followPending}>
                  Ask again
                </button>
              )}
            </>
          )}
          {reading.llmEnabled && interpretation && (
            <div className="follow-ups">
              <p className="eyebrow">Follow up</p>
              {followUps.map((turn, index) => (
                <div key={`${turn.at}-${index}`} className={`follow-turn is-${turn.role}`}>
                  <p className="quiet">{turn.role === "user" ? "You" : "Cartomant"}</p>
                  <div className="prose">
                    {turn.content.split(/\n\n+/).map((paragraph, part) => (
                      <p key={part}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              ))}
              {followPending && <OracleLoader tradition={reading.method.tradition} lines={READING_LINES} />}
              <form className="follow-form" onSubmit={(event) => void sendFollowUp(event)}>
                <label>
                  <span>Ask about this cast</span>
                  <textarea
                    value={followText}
                    onChange={(event) => setFollowText(event.target.value)}
                    maxLength={800}
                    rows={3}
                    disabled={followPending || pending}
                  />
                </label>
                <button className="primary" type="submit" disabled={followPending || pending || !followText.trim()}>
                  {followPending ? "Asking" : "Ask"}
                </button>
              </form>
            </div>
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
  draws,
  indexOf,
  turned,
  focus,
  onTurn,
}: {
  reading: Reading;
  draws: Draw[];
  indexOf: (draw: Draw) => number;
  turned: number[];
  focus: number;
  onTurn: (index: number) => void;
}) {
  if (reading.spread.id === "celtic-cross" && draws.length === 10) {
    const at = (i: number) => indexOf(draws[i]!);
    return (
      <div className="celtic">
        <div className="celtic-board">
          <CardSlot draw={draws[4]!} index={at(4)} turned={turned.includes(at(4))} active={focus === at(4)} presentation={reading.method.presentation} onTurn={onTurn} className="c-crown" />
          <CardSlot draw={draws[3]!} index={at(3)} turned={turned.includes(at(3))} active={focus === at(3)} presentation={reading.method.presentation} onTurn={onTurn} className="c-past" />
          <div className="c-center">
            <CardSlot draw={draws[0]!} index={at(0)} turned={turned.includes(at(0))} active={focus === at(0)} presentation={reading.method.presentation} onTurn={onTurn} />
            <CardSlot draw={draws[1]!} index={at(1)} turned={turned.includes(at(1))} active={focus === at(1)} presentation={reading.method.presentation} onTurn={onTurn} className="crossing" />
          </div>
          <CardSlot draw={draws[5]!} index={at(5)} turned={turned.includes(at(5))} active={focus === at(5)} presentation={reading.method.presentation} onTurn={onTurn} className="c-near" />
          <CardSlot draw={draws[2]!} index={at(2)} turned={turned.includes(at(2))} active={focus === at(2)} presentation={reading.method.presentation} onTurn={onTurn} className="c-root" />
        </div>
        <div className="celtic-staff">
          {[6, 7, 8, 9].map((slot) => {
            const index = at(slot);
            return (
              <CardSlot
                key={index}
                draw={draws[slot]!}
                index={index}
                turned={turned.includes(index)}
                active={focus === index}
                presentation={reading.method.presentation}
                onTurn={onTurn}
              />
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <div className={`spread spread-${reading.spread.id}`}>
      {draws.map((draw) => {
        const index = indexOf(draw);
        return (
          <CardSlot
            key={`${draw.object.key}-${index}`}
            draw={draw}
            index={index}
            turned={turned.includes(index)}
            active={focus === index}
            presentation={reading.method.presentation}
            onTurn={onTurn}
          />
        );
      })}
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
        <span className="ocard-back" aria-hidden="true" draggable={false} />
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
