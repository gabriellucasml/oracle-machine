import type { ReactNode } from "react";

export function RitualShell({
  title,
  body,
  status,
  children,
  onReset,
  busy,
}: {
  title: string;
  body: string;
  status: string;
  children: ReactNode;
  onReset: () => void;
  busy: boolean;
}) {
  return (
    <section className="ritual">
      <div className="ritual-copy">
        <p className="eyebrow">The mix</p>
        <h2>{title}</h2>
        <p>{body}</p>
        <p className="quiet">{status}</p>
        <div className="row">
          <button className="ghost" type="button" onClick={onReset} disabled={busy}>
            Begin again
          </button>
        </div>
      </div>
      <div className="ritual-play">
        {children}
      </div>
    </section>
  );
}
