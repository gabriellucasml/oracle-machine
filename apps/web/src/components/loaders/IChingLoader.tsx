export function IChingLoader({ label }: { label: string }) {
  return (
    <div className="oracle-loader" role="status" aria-live="polite">
      <svg className="ol-iching" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
        <g className="ol-bagua" strokeWidth="1.2" opacity="0.55">
          <circle cx="60" cy="60" r="54" strokeOpacity="0.22" strokeDasharray="2 4" />
          <g transform="rotate(0 60 60)">
            <line x1="55.5" y1="13.5" x2="64.5" y2="13.5" />
            <line x1="55.5" y1="11" x2="64.5" y2="11" />
            <line x1="55.5" y1="8.5" x2="64.5" y2="8.5" />
          </g>
          <g transform="rotate(45 60 60)">
            <line x1="55.5" y1="13.5" x2="58.8" y2="13.5" />
            <line x1="61.2" y1="13.5" x2="64.5" y2="13.5" />
            <line x1="55.5" y1="11" x2="64.5" y2="11" />
            <line x1="55.5" y1="8.5" x2="64.5" y2="8.5" />
          </g>
          <g transform="rotate(90 60 60)">
            <line x1="55.5" y1="13.5" x2="58.8" y2="13.5" />
            <line x1="61.2" y1="13.5" x2="64.5" y2="13.5" />
            <line x1="55.5" y1="11" x2="64.5" y2="11" />
            <line x1="55.5" y1="8.5" x2="58.8" y2="8.5" />
            <line x1="61.2" y1="8.5" x2="64.5" y2="8.5" />
          </g>
          <g transform="rotate(135 60 60)">
            <line x1="55.5" y1="13.5" x2="58.8" y2="13.5" />
            <line x1="61.2" y1="13.5" x2="64.5" y2="13.5" />
            <line x1="55.5" y1="11" x2="58.8" y2="11" />
            <line x1="61.2" y1="11" x2="64.5" y2="11" />
            <line x1="55.5" y1="8.5" x2="64.5" y2="8.5" />
          </g>
          <g transform="rotate(180 60 60)">
            <line x1="55.5" y1="13.5" x2="58.8" y2="13.5" />
            <line x1="61.2" y1="13.5" x2="64.5" y2="13.5" />
            <line x1="55.5" y1="11" x2="58.8" y2="11" />
            <line x1="61.2" y1="11" x2="64.5" y2="11" />
            <line x1="55.5" y1="8.5" x2="58.8" y2="8.5" />
            <line x1="61.2" y1="8.5" x2="64.5" y2="8.5" />
          </g>
          <g transform="rotate(225 60 60)">
            <line x1="55.5" y1="13.5" x2="64.5" y2="13.5" />
            <line x1="55.5" y1="11" x2="58.8" y2="11" />
            <line x1="61.2" y1="11" x2="64.5" y2="11" />
            <line x1="55.5" y1="8.5" x2="58.8" y2="8.5" />
            <line x1="61.2" y1="8.5" x2="64.5" y2="8.5" />
          </g>
          <g transform="rotate(270 60 60)">
            <line x1="55.5" y1="13.5" x2="64.5" y2="13.5" />
            <line x1="55.5" y1="11" x2="58.8" y2="11" />
            <line x1="61.2" y1="11" x2="64.5" y2="11" />
            <line x1="55.5" y1="8.5" x2="64.5" y2="8.5" />
          </g>
          <g transform="rotate(315 60 60)">
            <line x1="55.5" y1="13.5" x2="64.5" y2="13.5" />
            <line x1="55.5" y1="11" x2="64.5" y2="11" />
            <line x1="55.5" y1="8.5" x2="58.8" y2="8.5" />
            <line x1="61.2" y1="8.5" x2="64.5" y2="8.5" />
          </g>
        </g>
        <circle className="ol-meridian" cx="60" cy="60" r="34" strokeWidth="1" strokeOpacity="0.28" strokeDasharray="1 5" />
        <g strokeWidth="2.4">
          <HexLine className="ol-line-1" y={73} />
          <HexLine className="ol-line-2" y={67.8} />
          <HexLine className="ol-line-3" y={62.6} />
          <HexLine className="ol-line-4" y={57.4} />
          <HexLine className="ol-line-5" y={52.2} />
          <HexLine className="ol-line-6" y={47} />
        </g>
      </svg>
      <span className="oracle-loader__label">{label}</span>
    </div>
  );
}

function HexLine({ className, y }: { className: string; y: number }) {
  return (
    <g className={`ol-hex-line ${className}`}>
      <line x1="46" y1={y} x2="57.2" y2={y} />
      <line x1="62.8" y1={y} x2="74" y2={y} />
      <line className="ol-yang-bridge" x1="56.5" y1={y} x2="63.5" y2={y} />
    </g>
  );
}
