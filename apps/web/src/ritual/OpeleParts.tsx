const SEED_Y = [46, 74, 102, 130] as const;

export function placeSeeds(bits: string, dx: number) {
  return bits.split("").slice(0, 4).map((bit, index) => (
    <Seed key={`${dx}-${index}`} open={bit === "1"} transform={`translate(${dx} ${SEED_Y[index] - 19})`} />
  ));
}

export function Seed({ open, transform }: { open: boolean; transform: string }) {
  return (
    <g transform={transform} fill="none" stroke="currentColor" strokeLinecap="round">
      <ellipse cx="100" cy="19" rx="5.2" ry="7.4" strokeWidth="2.1" fill="var(--bg)" />
      {open ? (
        <>
          <ellipse cx="100" cy="19" rx="2.7" ry="4.6" strokeWidth="1" strokeOpacity="0.7" />
          <line x1="100" y1="15.4" x2="100" y2="22.6" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <line x1="98.3" y1="13.8" x2="98.3" y2="24.2" strokeWidth="1.6" />
          <line x1="101.7" y1="13.8" x2="101.7" y2="24.2" strokeWidth="1.6" />
        </>
      )}
    </g>
  );
}

export function OpeleCord() {
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M 68 37.2 C 68 13, 132 13, 132 37.2" strokeWidth="1.6" />
      <circle cx="100" cy="15.2" r="2.2" strokeWidth="1.4" />
      <line x1="97.8" y1="18.6" x2="102.2" y2="18.6" strokeWidth="1.2" />

      <path d="M 66.2 37.6 C 67.2 38.8, 68.8 38.8, 69.8 37.6" strokeWidth="1.3" />
      <path d="M 66.2 54.4 C 67.2 53.2, 68.8 53.2, 69.8 54.4" strokeWidth="1.3" />
      <line x1="68" y1="54.8" x2="68" y2="65.2" strokeWidth="1.5" />
      <circle cx="68" cy="60" r="1.1" fill="currentColor" stroke="none" />
      <path d="M 66.2 65.6 C 67.2 66.8, 68.8 66.8, 69.8 65.6" strokeWidth="1.3" />

      <path d="M 66.2 82.4 C 67.2 81.2, 68.8 81.2, 69.8 82.4" strokeWidth="1.3" />
      <line x1="68" y1="82.8" x2="68" y2="93.2" strokeWidth="1.5" />
      <circle cx="68" cy="88" r="1.1" fill="currentColor" stroke="none" />
      <path d="M 66.2 93.6 C 67.2 94.8, 68.8 94.8, 69.8 93.6" strokeWidth="1.3" />

      <path d="M 66.2 110.4 C 67.2 109.2, 68.8 109.2, 69.8 110.4" strokeWidth="1.3" />
      <line x1="68" y1="110.8" x2="68" y2="121.2" strokeWidth="1.5" />
      <circle cx="68" cy="116" r="1.1" fill="currentColor" stroke="none" />
      <path d="M 66.2 121.6 C 67.2 122.8, 68.8 122.8, 69.8 121.6" strokeWidth="1.3" />

      <path d="M 66.2 138.4 C 67.2 137.2, 68.8 137.2, 69.8 138.4" strokeWidth="1.3" />
      <line x1="68" y1="138.8" x2="68" y2="147.5" strokeWidth="1.5" />
      <circle cx="68" cy="150" r="2.2" strokeWidth="1.5" />
      <line x1="68" y1="152.2" x2="68" y2="155.5" strokeWidth="1.4" />

      <path d="M 130.2 37.6 C 131.2 38.8, 132.8 38.8, 133.8 37.6" strokeWidth="1.3" />
      <path d="M 130.2 54.4 C 131.2 53.2, 132.8 53.2, 133.8 54.4" strokeWidth="1.3" />
      <line x1="132" y1="54.8" x2="132" y2="65.2" strokeWidth="1.5" />
      <circle cx="132" cy="60" r="1.1" fill="currentColor" stroke="none" />
      <path d="M 130.2 65.6 C 131.2 66.8, 132.8 66.8, 133.8 65.6" strokeWidth="1.3" />

      <path d="M 130.2 82.4 C 131.2 81.2, 132.8 81.2, 133.8 82.4" strokeWidth="1.3" />
      <line x1="132" y1="82.8" x2="132" y2="93.2" strokeWidth="1.5" />
      <circle cx="132" cy="88" r="1.1" fill="currentColor" stroke="none" />
      <path d="M 130.2 93.6 C 131.2 94.8, 132.8 94.8, 133.8 93.6" strokeWidth="1.3" />

      <path d="M 130.2 110.4 C 131.2 109.2, 132.8 109.2, 133.8 110.4" strokeWidth="1.3" />
      <line x1="132" y1="110.8" x2="132" y2="121.2" strokeWidth="1.5" />
      <circle cx="132" cy="116" r="1.1" fill="currentColor" stroke="none" />
      <path d="M 130.2 121.6 C 131.2 122.8, 132.8 122.8, 133.8 121.6" strokeWidth="1.3" />

      <path d="M 130.2 138.4 C 131.2 137.2, 132.8 137.2, 133.8 138.4" strokeWidth="1.3" />
      <line x1="132" y1="138.8" x2="132" y2="147.5" strokeWidth="1.5" />
      <circle cx="132" cy="150" r="2.2" strokeWidth="1.5" />
      <circle cx="132" cy="155.5" r="1.7" fill="currentColor" stroke="none" />
      <line x1="132" y1="157.2" x2="132" y2="160.5" strokeWidth="1.4" />
    </g>
  );
}

/** Neutral closed shells for the ritual handle; the reading shows the cast bits. */
export function RitualOpele({ swing = 0 }: { swing?: number }) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const angle = reduced ? 0 : swing;
  return (
    <svg className="opele ritual-opele" viewBox="56 8 88 158" role="img" aria-label="Ọ̀pẹ̀lẹ̀ chain">
      <g style={{ transformOrigin: "100px 15.2px", transform: `rotate(${angle * 0.35}deg)` }}>
        <OpeleCord />
        {placeSeeds("0000", -32)}
        {placeSeeds("0000", 32)}
      </g>
    </svg>
  );
}
