export function IfaLoader({ label }: { label: string }) {
  return (
    <div className="oracle-loader" role="status" aria-live="polite">
      <svg className="ol-ifa" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <g className="ol-olodu" strokeWidth="1.1" opacity="0.45">
          <circle cx="60" cy="60" r="54" strokeOpacity="0.22" strokeDasharray="2 4" />
          {OLDU_MARKS.map((turn) => (
            <g key={turn} transform={`rotate(${turn} 60 60)`}>
              <line x1="60" y1="6" x2="60" y2={turn % 45 === 0 ? 9.5 : 8.5} />
            </g>
          ))}
        </g>
        <path d="M 38 33 C 38 14, 82 14, 82 33" strokeWidth="1.5" />
        <circle cx="60" cy="14.8" r="2.1" strokeWidth="1.3" />
        <line x1="57.9" y1="18" x2="62.1" y2="18" strokeWidth="1.15" />
        <g className="ol-leg-left">
          <line x1="38" y1="33" x2="38" y2="104" strokeWidth="1.3" />
          <circle cx="38" cy="51" r="1" fill="currentColor" stroke="none" />
          <circle cx="38" cy="69" r="1" fill="currentColor" stroke="none" />
          <circle cx="38" cy="87" r="1" fill="currentColor" stroke="none" />
          <circle cx="38" cy="106.2" r="1.9" strokeWidth="1.35" />
          <line x1="38" y1="108.1" x2="38" y2="111.5" strokeWidth="1.3" />
          <Shell className="ol-l1" x={38} y={42} />
          <Shell className="ol-l2" x={38} y={60} />
          <Shell className="ol-l3" x={38} y={78} />
          <Shell className="ol-l4" x={38} y={96} />
        </g>
        <g className="ol-leg-right">
          <line x1="82" y1="33" x2="82" y2="104" strokeWidth="1.3" />
          <circle cx="82" cy="51" r="1" fill="currentColor" stroke="none" />
          <circle cx="82" cy="69" r="1" fill="currentColor" stroke="none" />
          <circle cx="82" cy="87" r="1" fill="currentColor" stroke="none" />
          <circle cx="82" cy="106.2" r="1.9" strokeWidth="1.35" />
          <circle cx="82" cy="110.8" r="1.5" fill="currentColor" stroke="none" />
          <line x1="82" y1="112.3" x2="82" y2="115.5" strokeWidth="1.3" />
          <Shell className="ol-r1" x={82} y={42} />
          <Shell className="ol-r2" x={82} y={60} />
          <Shell className="ol-r3" x={82} y={78} />
          <Shell className="ol-r4" x={82} y={96} />
        </g>
      </svg>
      <span className="oracle-loader__label">{label}</span>
    </div>
  );
}

const OLDU_MARKS = [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5];

function Shell({ className, x, y }: { className: string; x: number; y: number }) {
  return (
    <g className={className} transform={`translate(${x} ${y})`}>
      <ellipse rx="4.4" ry="6.2" strokeWidth="1.8" fill="var(--bg)" />
      <g className="ol-shell-open">
        <ellipse rx="2.2" ry="3.8" strokeWidth="0.9" strokeOpacity="0.7" />
        <line x1="0" y1="-2.8" x2="0" y2="2.8" strokeWidth="1.3" />
      </g>
      <g className="ol-shell-closed">
        <line x1="-1.4" y1="-4.1" x2="-1.4" y2="4.1" strokeWidth="1.35" />
        <line x1="1.4" y1="-4.1" x2="1.4" y2="4.1" strokeWidth="1.35" />
      </g>
    </g>
  );
}
