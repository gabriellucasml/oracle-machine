export function LenormandLoader({ label }: { label: string }) {
  return (
    <div className="oracle-loader" role="status" aria-live="polite">
      <div className="ol-lenormand" aria-hidden="true">
        <svg className="ol-lenormand-ring" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <g className="ol-piquet" opacity="0.6">
            <circle cx="60" cy="60" r="55" strokeWidth="0.9" strokeOpacity="0.25" />
            <circle cx="60" cy="60" r="52.6" strokeWidth="0.65" strokeOpacity="0.18" strokeDasharray="1.2 3.2" />
            <Spade turn={0} />
            <Spade turn={180} />
            <Heart turn={45} />
            <Heart turn={225} />
            <Club turn={90} />
            <Club turn={270} />
            <Diamond turn={135} />
            <Diamond turn={315} />
            <g fill="currentColor" stroke="none" opacity="0.65">
              {PIQUET_DOTS.map((turn) => (
                <circle key={turn} cx="60" cy="9.8" r="0.65" transform={`rotate(${turn} 60 60)`} />
              ))}
            </g>
          </g>
          <circle className="ol-compass" cx="60" cy="60" r="40" strokeWidth="0.9" strokeOpacity="0.26" strokeDasharray="1.4 3.6" />
        </svg>
        <div className="ol-line">
          <div className="ol-slot ol-slot-1">
            <div className="ol-face ol-front">
              <svg viewBox="0 0 36 56" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                <CardFrame numeral="2" pip="diamond" />
                <circle cx="15.2" cy="28.2" r="3.1" strokeWidth="1.45" />
                <circle cx="20.8" cy="28.2" r="3.1" strokeWidth="1.45" />
                <circle cx="15.2" cy="33.8" r="3.1" strokeWidth="1.45" />
                <circle cx="20.8" cy="33.8" r="3.1" strokeWidth="1.45" />
                <path d="M 18 35.5 Q 18 41.5 15.2 44.2" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="ol-face ol-back">
              <svg viewBox="0 0 36 56" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                <CardFrame numeral="27" pip="spade" />
                <rect x="8.5" y="25.5" width="19" height="13.5" rx="1.4" strokeWidth="1.55" />
                <polyline points="8.8,26 18,33.2 27.2,26" strokeWidth="1.4" />
                <circle cx="18" cy="33.2" r="1.4" fill="currentColor" stroke="none" />
              </svg>
            </div>
          </div>
          <div className="ol-slot ol-slot-2">
            <div className="ol-face ol-front">
              <svg viewBox="0 0 36 56" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                <CardFrame numeral="30" pip="spade" heavy />
                <path d="M 18 20.5 C 15.8 24.5, 16.2 29.5, 18 35.5 C 19.8 29.5, 20.2 24.5, 18 20.5 Z" strokeWidth="1.5" />
                <path d="M 18 34.5 C 14.2 31.5, 10.2 31.8, 10.6 35.2 C 11 37.8, 14.5 37.6, 17 36.2" strokeWidth="1.45" />
                <path d="M 18 34.5 C 21.8 31.5, 25.8 31.8, 25.4 35.2 C 25 37.8, 21.5 37.6, 19 36.2" strokeWidth="1.45" />
                <line x1="13" y1="38.2" x2="23" y2="38.2" strokeWidth="1.5" />
                <line x1="18" y1="35.5" x2="18" y2="43.5" strokeWidth="1.6" />
              </svg>
            </div>
            <div className="ol-face ol-back">
              <svg viewBox="0 0 36 56" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                <CardFrame numeral="16" pip="heart" heavy />
                <line x1="18" y1="21.5" x2="18" y2="43.5" strokeWidth="1.55" />
                <line x1="8.5" y1="32.5" x2="27.5" y2="32.5" strokeWidth="1.55" />
                <line x1="12.2" y1="26.7" x2="23.8" y2="38.3" strokeWidth="1.2" />
                <line x1="23.8" y1="26.7" x2="12.2" y2="38.3" strokeWidth="1.2" />
                <circle cx="18" cy="32.5" r="2.2" fill="var(--bg)" strokeWidth="1.3" />
              </svg>
            </div>
          </div>
          <div className="ol-slot ol-slot-3">
            <div className="ol-face ol-front">
              <svg viewBox="0 0 36 56" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                <CardFrame numeral="33" pip="diamond" />
                <circle cx="18" cy="24.5" r="4.2" strokeWidth="1.6" />
                <line x1="18" y1="28.7" x2="18" y2="43.5" strokeWidth="1.7" />
                <line x1="18" y1="38.5" x2="22.8" y2="38.5" strokeWidth="1.6" />
                <line x1="18" y1="42.2" x2="23.5" y2="42.2" strokeWidth="1.6" />
              </svg>
            </div>
            <div className="ol-face ol-back">
              <svg viewBox="0 0 36 56" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                <CardFrame numeral="25" pip="club" />
                <polygon points="18,21.2 21.2,24.2 18,27.2 14.8,24.2" strokeWidth="1.4" />
                <circle cx="18" cy="34.8" r="7.4" strokeWidth="1.75" />
              </svg>
            </div>
          </div>
        </div>
      </div>
      <span className="oracle-loader__label">{label}</span>
    </div>
  );
}

const PIQUET_DOTS = [15, 30, 60, 75, 105, 120, 150, 165, 195, 210, 240, 255, 285, 300, 330, 345];

function Spade({ turn }: { turn: number }) {
  return (
    <g transform={`rotate(${turn} 60 60)`} fill="currentColor" stroke="none">
      <path d="M 60 7.2 C 58.2 9.2, 57.4 10.3, 58.3 11.2 C 58.9 11.7, 59.6 11.4, 59.8 10.9 L 59.3 12.4 L 60.7 12.4 L 60.2 10.9 C 60.4 11.4, 61.1 11.7, 61.7 11.2 C 62.6 10.3, 61.8 9.2, 60 7.2 Z" />
    </g>
  );
}

function Heart({ turn }: { turn: number }) {
  return (
    <g transform={`rotate(${turn} 60 60)`} fill="currentColor" stroke="none">
      <path d="M 60 12.3 C 58.2 10.8, 57.4 9.7, 58.2 8.7 C 58.8 8.0, 59.7 8.3, 60 9.0 C 60.3 8.3, 61.2 8.0, 61.8 8.7 C 62.6 9.7, 61.8 10.8, 60 12.3 Z" />
    </g>
  );
}

function Club({ turn }: { turn: number }) {
  return (
    <g transform={`rotate(${turn} 60 60)`} fill="currentColor" stroke="none">
      <circle cx="60" cy="8.4" r="1.15" />
      <circle cx="58.7" cy="10.2" r="1.15" />
      <circle cx="61.3" cy="10.2" r="1.15" />
      <path d="M 59.7 10.3 L 59.2 12.4 L 60.8 12.4 L 60.3 10.3 Z" />
    </g>
  );
}

function Diamond({ turn }: { turn: number }) {
  return (
    <g transform={`rotate(${turn} 60 60)`} fill="currentColor" stroke="none">
      <polygon points="60,7.3 61.9,9.8 60,12.3 58.1,9.8" />
    </g>
  );
}

function CardFrame({ numeral, pip, heavy = false }: { numeral: string; pip: "spade" | "heart" | "diamond" | "club"; heavy?: boolean }) {
  return (
    <>
      <rect x="1.5" y="1.5" width="33" height="53" rx="2.8" fill="var(--bg)" strokeWidth={heavy ? 1.75 : 1.6} />
      <line x1="5" y1="14.5" x2="31" y2="14.5" strokeWidth="0.75" strokeOpacity={heavy ? 0.45 : 0.35} />
      <text className="ol-index" x="5" y="11.2">{numeral}</text>
      {pip === "diamond" && <polygon points="27.5,6.2 30.2,9 27.5,11.8 24.8,9" fill="currentColor" stroke="none" />}
      {pip === "spade" && (
        <path d="M 27.5 6 C 25.3 8.4, 24.4 9.7, 25.5 10.7 C 26.2 11.3, 27.0 10.9, 27.2 10.3 L 26.7 12.1 L 28.3 12.1 L 27.8 10.3 C 28.0 10.9, 28.8 11.3, 29.5 10.7 C 30.6 9.7, 29.7 8.4, 27.5 6 Z" fill="currentColor" stroke="none" />
      )}
      {pip === "heart" && (
        <path d="M 27.5 11.9 C 25.2 10.1, 24.3 8.8, 25.3 7.5 C 26.0 6.7, 27.1 7.0, 27.5 7.9 C 27.9 7.0, 29.0 6.7, 29.7 7.5 C 30.7 8.8, 29.8 10.1, 27.5 11.9 Z" fill="currentColor" stroke="none" />
      )}
      {pip === "club" && (
        <g fill="currentColor" stroke="none">
          <circle cx="27.5" cy="7.4" r="1.4" />
          <circle cx="26" cy="9.6" r="1.4" />
          <circle cx="29" cy="9.6" r="1.4" />
          <path d="M 27.1 9.8 L 26.5 12.2 L 28.5 12.2 L 27.9 9.8 Z" />
        </g>
      )}
    </>
  );
}
