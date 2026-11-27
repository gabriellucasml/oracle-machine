import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { MethodIcon } from "../components/MethodIcon";
import { Reveal } from "../components/Reveal";
import { RitualField } from "../components/RitualField";
import type { MechanicId, Method, Reading, RitualSample } from "../types";

export function CastPage() {
  const { slug = "" } = useParams();
  const [method, setMethod] = useState<Method | null>(null);
  const [phase, setPhase] = useState<"setup" | "ritual" | "reveal">("setup");
  const [question, setQuestion] = useState("");
  const [spreadId, setSpreadId] = useState("");
  const [mechanic, setMechanic] = useState<MechanicId>("fisher-yates");
  const [reversals, setReversals] = useState(false);
  const [reading, setReading] = useState<Reading | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPhase("setup");
    setReading(null);
    api.method(slug)
      .then(({ method: next }) => {
        setMethod(next);
        setSpreadId(next.spreads[0]?.id ?? "");
        setMechanic(next.mechanic);
        setReversals(next.reversals.defaultOn);
        setError("");
      })
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "That desk was not found."));
  }, [slug]);

  async function cut(samples: RitualSample[], clientEntropy: string) {
    if (!method) return;
    setBusy(true);
    setError("");
    try {
      const next = await api.cast({
        methodSlug: method.slug,
        spreadId,
        question,
        mechanic,
        reversals,
        ritual: samples,
        clientEntropy,
      });
      setReading(next);
      setPhase("reveal");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The cast failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!method) return <p>{error || "Opening the desk…"}</p>;
  if (phase === "reveal" && reading) return <Reveal reading={reading} fresh />;

  return (
    <section className="setup">
      <div className="page-mark" aria-hidden="true">
        <MethodIcon tradition={method.tradition} />
      </div>
      <p className="eyebrow">Cartomant</p>
      <h1>{method.name}</h1>
      <p className="framing">{method.framing}</p>
      {error && <p className="error">{error}</p>}
      {phase === "setup" ? (
        <>
          <label>
            <span>Question, if you have one</span>
            <textarea value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500} />
          </label>
          <div className="choices">
            {method.spreads.map((spread) => (
              <button key={spread.id} type="button" className={`choice ${spreadId === spread.id ? "on" : ""}`} onClick={() => setSpreadId(spread.id)}>
                <input type="radio" checked={spreadId === spread.id} readOnly />
                <span>
                  <strong>{spread.name}</strong>
                  <br />
                  {spread.summary}
                </span>
              </button>
            ))}
          </div>
          {method.allowedMechanics.length > 1 && (
            <label>
              <span>Casting method</span>
              <select value={mechanic} onChange={(event) => setMechanic(event.target.value as MechanicId)}>
                {method.allowedMechanics.map((item) => (
                  <option key={item} value={item}>{item === "yarrow-stalk" ? "Yarrow stalks" : "Three coins"}</option>
                ))}
              </select>
            </label>
          )}
          {method.reversals.supported && (
            <label className="row">
              <input type="checkbox" checked={reversals} onChange={(event) => setReversals(event.target.checked)} />
              <span>Allow reversals</span>
            </label>
          )}
          <div className="row">
            <button className="primary" type="button" onClick={() => setPhase("ritual")}>Shuffle</button>
            <Link to={`/library/${method.slug}`}>Open the library</Link>
          </div>
        </>
      ) : (
        <>
          <RitualField
            busy={busy}
            tradition={method.tradition}
            mechanic={mechanic}
            pickCount={method.spreads.find((spread) => spread.id === spreadId)?.positions.length ?? 3}
            onCut={(samples, entropy) => void cut(samples, entropy)}
          />
          <button className="ghost" type="button" onClick={() => setPhase("setup")}>Return to the question</button>
        </>
      )}
    </section>
  );
}
