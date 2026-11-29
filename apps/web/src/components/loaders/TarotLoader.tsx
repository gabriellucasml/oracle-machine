const ARCANA = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

export function TarotLoader({ label }: { label: string }) {
  return (
    <div className="oracle-loader" role="status" aria-live="polite">
      <div className="ol-tarot" aria-hidden="true">
        <svg className="ol-tarot-ring" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeLinecap="round">
          <g className="ol-arcana" opacity="0.58">
            <circle cx="60" cy="60" r="55" strokeWidth="0.9" strokeOpacity="0.22" strokeDasharray="1.5 3.5" />
            {ARCANA.map((numeral, index) => (
              <g key={numeral} transform={`rotate(${(index * 360) / 22} 60 60)`}>
                <text className="ol-numeral" x="60" y="10.8">{numeral}</text>
              </g>
            ))}
          </g>
          <circle className="ol-meridian" cx="60" cy="60" r="37" strokeWidth="1" strokeOpacity="0.26" strokeDasharray="1.5 4.5" />
        </svg>
        <div className="ol-deck">
          <div className="ol-card ol-wands">
            <svg viewBox="0 0 40 58" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1.5" y="1.5" width="37" height="55" rx="3.2" fill="var(--bg)" strokeWidth="1.6" />
              <rect x="4.5" y="4.5" width="31" height="49" rx="1.6" strokeWidth="0.8" strokeOpacity="0.45" />
              <line x1="20" y1="14.5" x2="20" y2="44" strokeWidth="1.8" />
              <path d="M 18.2 14.8 Q 20 11.8 21.8 14.8" strokeWidth="1.3" />
              <path d="M 20 21.5 C 16.4 21, 14.8 18.4, 16.4 16.8 C 18 17.8, 19.2 19.8, 20 21.5 Z" strokeWidth="1.2" />
              <path d="M 20 28.5 C 23.6 28, 25.2 25.4, 23.6 23.8 C 22 24.8, 20.8 26.8, 20 28.5 Z" strokeWidth="1.2" />
              <path d="M 20 35.5 C 16.7 35, 15.3 32.6, 16.7 31.2 C 18.1 32.2, 19.2 34, 20 35.5 Z" strokeWidth="1.2" />
            </svg>
          </div>
          <div className="ol-card ol-cups">
            <svg viewBox="0 0 40 58" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1.5" y="1.5" width="37" height="55" rx="3.2" fill="var(--bg)" strokeWidth="1.6" />
              <rect x="4.5" y="4.5" width="31" height="49" rx="1.6" strokeWidth="0.8" strokeOpacity="0.45" />
              <ellipse cx="20" cy="18.5" rx="7" ry="1.8" strokeWidth="1.3" />
              <path d="M 13 18.5 C 13 26.5, 16.2 30.5, 20 30.5 C 23.8 30.5, 27 26.5, 27 18.5" strokeWidth="1.55" />
              <line x1="20" y1="30.5" x2="20" y2="39.5" strokeWidth="1.6" />
              <circle cx="20" cy="34.8" r="1.4" fill="currentColor" stroke="none" />
              <path d="M 14.5 41.8 C 16.5 39.6, 23.5 39.6, 25.5 41.8 Z" strokeWidth="1.4" />
            </svg>
          </div>
          <div className="ol-card ol-swords">
            <svg viewBox="0 0 40 58" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1.5" y="1.5" width="37" height="55" rx="3.2" fill="var(--bg)" strokeWidth="1.6" />
              <rect x="4.5" y="4.5" width="31" height="49" rx="1.6" strokeWidth="0.8" strokeOpacity="0.45" />
              <path d="M 20 13.5 L 22.1 17.5 L 21.6 34.5 L 18.4 34.5 L 17.9 17.5 Z" strokeWidth="1.45" />
              <line x1="20" y1="17" x2="20" y2="33.5" strokeWidth="0.9" strokeOpacity="0.65" />
              <path d="M 13.5 34.8 Q 20 36.2 26.5 34.8" strokeWidth="1.8" />
              <line x1="20" y1="35.5" x2="20" y2="41.5" strokeWidth="1.7" />
              <circle cx="20" cy="43.2" r="1.7" strokeWidth="1.35" />
            </svg>
          </div>
          <div className="ol-card ol-pentacles">
            <svg viewBox="0 0 40 58" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1.5" y="1.5" width="37" height="55" rx="3.2" fill="var(--bg)" strokeWidth="1.6" />
              <rect x="4.5" y="4.5" width="31" height="49" rx="1.6" strokeWidth="0.8" strokeOpacity="0.45" />
              <circle cx="20" cy="29" r="10.2" strokeWidth="1.55" />
              <circle cx="20" cy="29" r="8.2" strokeWidth="0.75" strokeOpacity="0.5" />
              <polygon points="20,21 24.7,35.47 12.39,26.53 27.61,26.53 15.3,35.47" strokeWidth="1.15" />
            </svg>
          </div>
        </div>
      </div>
      <span className="oracle-loader__label">{label}</span>
    </div>
  );
}
