import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { MethodIcon, methodHasIcon } from "../components/MethodIcon";
import type { EngineInfo, Method, ReadingSummary } from "../types";

export function HomePage() {
  const [methods, setMethods] = useState<Method[]>([]);
  const [readings, setReadings] = useState<ReadingSummary[]>([]);
  const [engine, setEngine] = useState<EngineInfo | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.methods(), api.readings(), api.engine()])
      .then(([methodBody, readingBody, engineBody]) => {
        setMethods(methodBody.methods);
        setReadings(readingBody.readings);
        setEngine(engineBody);
      })
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "The desk did not open."));
  }, []);

  return (
    <>
      <section className="hero">
        <p className="eyebrow">Cartomant</p>
        <h1>A desk for several ways of casting.</h1>
        <p className="quiet">Choose a system. The engine shuffles, throws, or builds the figure. A model speaks if you have given it one. Otherwise the book on the desk does.</p>
      </section>
      {error && <p className="error">{error}</p>}
      <div className="plates desk-plates">
        {methods.map((method) => (
          <Link key={method.slug} className="plate" to={`/cast/${method.slug}`}>
            <span className="plate-mark">
              {methodHasIcon(method.tradition) ? <MethodIcon tradition={method.tradition} /> : <small>{method.tradition}</small>}
            </span>
            <div>
              <strong>{method.name}</strong>
              <span>{method.summary}</span>
            </div>
            <small>{method.objectCount ?? 0}</small>
          </Link>
        ))}
      </div>
      {readings.length > 0 && (
        <section className="recent">
          <h2>Recent</h2>
          <ul>
            {readings.map((reading) => (
              <li key={reading.id}>
                <Link to={`/reading/${reading.id}`}>
                  <span>{reading.title}</span>
                  <small>{reading.methodName}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {engine && (
        <details className="mix">
          <summary>How a cast is made</summary>
          <p>Atmospheric bytes, when the source answers, are XORed with operating-system entropy and with a SHA-256 of the gesture. That 256-bit mix keys a SHA-256 counter. The counter is only a stretch of the mix. It does not add luck of its own.</p>
          <p>A {engine.rejection.tarot.n}-card deck never uses byte modulo. Bytes at or above {engine.rejection.tarot.limit} are discarded, because {engine.rejection.tarot.space} is not divisible by {engine.rejection.tarot.n}. Lenormand discards at or above {engine.rejection.lenormand.limit}. The surviving values feed a Fisher–Yates shuffle.</p>
          <div className="fractions">
            <div>
              <h3>Yarrow</h3>
              {engine.yarrow.map((line) => (
                <p key={line.name}>{line.name} {line.weight}/{line.total}</p>
              ))}
            </div>
            <div>
              <h3>Three coins</h3>
              {engine.coins.map((line) => (
                <p key={line.name}>{line.name} {line.weight}/{line.total}</p>
              ))}
            </div>
            <div>
              <h3>Ifá study</h3>
              <p>{engine.ifa.bits} fair bits, {engine.ifa.principals} principals, {engine.ifa.figures} ordered pairs.</p>
            </div>
          </div>
        </details>
      )}
    </>
  );
}
