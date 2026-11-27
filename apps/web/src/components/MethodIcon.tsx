import { useId } from "react";
import type { Tradition } from "../types";
import { LenormandIcon } from "./LenormandIcon";

function useIconPrefix(): string {
  return useId().replace(/:/g, "");
}

const ICON_TRADITIONS = new Set<string>(["iching", "ifa", "tarot", "lenormand"]);

export function methodHasIcon(tradition: string): boolean {
  return ICON_TRADITIONS.has(tradition);
}

export function MethodIcon({ tradition }: { tradition: Tradition | string }) {
  if (tradition === "iching") return <IChingIcon />;
  if (tradition === "ifa") return <IfaIcon />;
  if (tradition === "tarot") return <TarotIcon />;
  if (tradition === "lenormand") return <LenormandIcon />;
  return null;
}

function IChingIcon() {
  const id = useIconPrefix();
  return (
    <svg className="method-icon iching-icon" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <polygon id={`${id}-out-1`} points="78.56,20 121.44,20 119.56,27 80.44,27" />
        <g id={`${id}-out-0`}>
          <polygon points="78.56,20 97.8,20 97.8,27 80.44,27" />
          <polygon points="102.2,20 121.44,20 119.56,27 102.2,27" />
        </g>
        <polygon id={`${id}-mid-1`} points="81.65,31.5 118.35,31.5 116.48,38.5 83.52,38.5" />
        <g id={`${id}-mid-0`}>
          <polygon points="81.65,31.5 97.8,31.5 97.8,38.5 83.52,38.5" />
          <polygon points="102.2,31.5 118.35,31.5 116.48,38.5 102.2,38.5" />
        </g>
        <polygon id={`${id}-in-1`} points="84.73,43 115.27,43 113.4,50 86.6,50" />
        <g id={`${id}-in-0`}>
          <polygon points="84.73,43 97.8,43 97.8,50 86.6,50" />
          <polygon points="102.2,43 115.27,43 113.4,50 102.2,50" />
        </g>
      </defs>
      <g fill="currentColor">
        <circle cx="100" cy="100" r="39" fill="none" stroke="currentColor" strokeWidth="2.6" />
        <path fillRule="evenodd" d="M 100 65.5 A 34.5 34.5 0 0 0 100 134.5 A 17.25 17.25 0 0 1 100 100 A 17.25 17.25 0 0 0 100 65.5 Z M 100 77.55 A 5.2 5.2 0 1 0 100 87.95 A 5.2 5.2 0 1 0 100 77.55 Z" />
        <circle cx="100" cy="117.25" r="5.2" />
        <g transform="rotate(0 100 100)"><use href={`#${id}-out-1`} /><use href={`#${id}-mid-0`} /><use href={`#${id}-in-1`} /></g>
        <g transform="rotate(45 100 100)"><use href={`#${id}-out-0`} /><use href={`#${id}-mid-0`} /><use href={`#${id}-in-0`} /></g>
        <g transform="rotate(90 100 100)"><use href={`#${id}-out-1`} /><use href={`#${id}-mid-1`} /><use href={`#${id}-in-0`} /></g>
        <g transform="rotate(135 100 100)"><use href={`#${id}-out-1`} /><use href={`#${id}-mid-1`} /><use href={`#${id}-in-1`} /></g>
        <g transform="rotate(180 100 100)"><use href={`#${id}-out-0`} /><use href={`#${id}-mid-1`} /><use href={`#${id}-in-0`} /></g>
        <g transform="rotate(225 100 100)"><use href={`#${id}-out-1`} /><use href={`#${id}-mid-0`} /><use href={`#${id}-in-0`} /></g>
        <g transform="rotate(270 100 100)"><use href={`#${id}-out-0`} /><use href={`#${id}-mid-0`} /><use href={`#${id}-in-1`} /></g>
        <g transform="rotate(315 100 100)"><use href={`#${id}-out-1`} /><use href={`#${id}-mid-1`} /><use href={`#${id}-in-0`} /></g>
      </g>
    </svg>
  );
}

function IfaIcon() {
  const id = useIconPrefix();
  return (
    <svg className="method-icon ifa-icon" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <g id={`${id}-cowrie`}>
          <ellipse cx="100" cy="19" rx="5.2" ry="7.4" fill="none" stroke="currentColor" strokeWidth="2.1" />
          <path d="M 100 12.2 C 98.8 16, 101.2 22, 100 25.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <g id={`${id}-border-motif`}>
          <polygon points="89,15 94.5,13.5 92.5,24" fill="currentColor" />
          <polyline points="96,25 100,13.5 104,25" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="111,15 105.5,13.5 107.5,24" fill="currentColor" />
        </g>
      </defs>
      <g fill="currentColor" stroke="currentColor">
        <circle cx="100" cy="100" r="92" fill="none" strokeWidth="3.2" />
        <path d="M 119.3 32.7 A 70 70 0 1 1 80.7 32.7" fill="none" strokeWidth="3" strokeLinecap="round" />
        <path d="M 85 11 Q 100 7 115 11 L 117 24 Q 112 18 106 18 L 100 21 L 94 18 Q 88 18 83 24 Z" stroke="none" />
        <path d="M 83 22 C 83 45, 92 56, 100 56 C 108 56, 117 45, 117 22" fill="none" strokeWidth="3" strokeLinecap="round" />
        <path d="M 83 26 C 78 26, 78 36, 84 36" fill="none" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 117 26 C 122 26, 122 36, 116 36" fill="none" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 87 24 Q 92 21 97 24" fill="none" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 103 24 Q 108 21 113 24" fill="none" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="92" cy="28.5" rx="4.2" ry="2.2" fill="none" strokeWidth="1.8" />
        <circle cx="92" cy="28.5" r="1.1" stroke="none" />
        <ellipse cx="108" cy="28.5" rx="4.2" ry="2.2" fill="none" strokeWidth="1.8" />
        <circle cx="108" cy="28.5" r="1.1" stroke="none" />
        <path d="M 98.5 25 L 98 35 Q 96 36.5 97.5 38 Q 100 39 102.5 38 Q 104 36.5 102 35 L 101.5 25" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 94 44 Q 100 41.5 106 44 Q 100 46.5 94 44 Z" fill="none" strokeWidth="1.8" strokeLinejoin="round" />
        <line x1="95.5" y1="44" x2="104.5" y2="44" strokeWidth="1.3" />
        <path d="M 97 49 Q 100 50.5 103 49" fill="none" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M 87 37 Q 88 41 90 43" fill="none" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M 113 37 Q 112 41 110 43" fill="none" strokeWidth="1.5" strokeLinecap="round" />
        <use href={`#${id}-cowrie`} transform="rotate(45 100 100)" />
        <use href={`#${id}-cowrie`} transform="rotate(90 100 100)" />
        <use href={`#${id}-cowrie`} transform="rotate(135 100 100)" />
        <use href={`#${id}-cowrie`} transform="rotate(180 100 100)" />
        <use href={`#${id}-cowrie`} transform="rotate(225 100 100)" />
        <use href={`#${id}-cowrie`} transform="rotate(270 100 100)" />
        <use href={`#${id}-cowrie`} transform="rotate(315 100 100)" />
        <use href={`#${id}-border-motif`} transform="rotate(22.5 100 100)" />
        <use href={`#${id}-border-motif`} transform="rotate(67.5 100 100)" />
        <use href={`#${id}-border-motif`} transform="rotate(112.5 100 100)" />
        <use href={`#${id}-border-motif`} transform="rotate(157.5 100 100)" />
        <use href={`#${id}-border-motif`} transform="rotate(202.5 100 100)" />
        <use href={`#${id}-border-motif`} transform="rotate(247.5 100 100)" />
        <use href={`#${id}-border-motif`} transform="rotate(292.5 100 100)" />
        <use href={`#${id}-border-motif`} transform="rotate(337.5 100 100)" />
        <g fill="none" strokeWidth="2.6" strokeLinecap="round">
          <line x1="65" y1="100" x2="72" y2="100" />
          <line x1="77" y1="100" x2="84" y2="100" />
          <line x1="89" y1="100" x2="95" y2="100" />
          <line x1="105" y1="100" x2="111" y2="100" />
          <line x1="116" y1="100" x2="123" y2="100" />
          <line x1="128" y1="100" x2="135" y2="100" />
          <line x1="100" y1="70" x2="100" y2="78" />
          <line x1="100" y1="84" x2="100" y2="94" />
          <line x1="100" y1="106" x2="100" y2="116" />
          <line x1="100" y1="122" x2="100" y2="130" />
        </g>
        <circle cx="100" cy="100" r="1.8" stroke="none" />
        <circle cx="100" cy="64" r="1.6" stroke="none" />
        <circle cx="100" cy="136" r="1.6" stroke="none" />
        <g stroke="none">
          <rect x="44.5" y="88" width="3" height="9" rx="1.5" />
          <rect x="52" y="88" width="3" height="9" rx="1.5" />
          <rect x="44.5" y="103" width="3" height="9" rx="1.5" />
          <rect x="52" y="103" width="3" height="9" rx="1.5" />
          <rect x="145" y="88" width="3" height="9" rx="1.5" />
          <rect x="152.5" y="88" width="3" height="9" rx="1.5" />
          <rect x="145" y="103" width="3" height="9" rx="1.5" />
          <rect x="152.5" y="103" width="3" height="9" rx="1.5" />
        </g>
        <path d="M 73 130 C 75 148, 87 154.5, 97 155" fill="none" strokeWidth="2" />
        <path d="M 103 155 C 113 154.5, 125 148, 127 130" fill="none" strokeWidth="2" />
        <circle cx="72.5" cy="127.5" r="2.8" fill="none" strokeWidth="2" />
        <circle cx="127.5" cy="127.5" r="2.8" fill="none" strokeWidth="2" />
        <circle cx="100" cy="155" r="3" fill="none" strokeWidth="2" />
        <g stroke="none">
          <ellipse cx="75.5" cy="136.5" rx="3.4" ry="2.3" transform="rotate(68 75.5 136.5)" />
          <ellipse cx="79.5" cy="143.5" rx="3.4" ry="2.3" transform="rotate(52 79.5 143.5)" />
          <ellipse cx="85.5" cy="149.5" rx="3.4" ry="2.3" transform="rotate(34 85.5 149.5)" />
          <ellipse cx="92.5" cy="153.5" rx="3.4" ry="2.3" transform="rotate(15 92.5 153.5)" />
          <ellipse cx="124.5" cy="136.5" rx="3.4" ry="2.3" transform="rotate(-68 124.5 136.5)" />
          <ellipse cx="120.5" cy="143.5" rx="3.4" ry="2.3" transform="rotate(-52 120.5 143.5)" />
          <ellipse cx="114.5" cy="149.5" rx="3.4" ry="2.3" transform="rotate(-34 114.5 149.5)" />
          <ellipse cx="107.5" cy="153.5" rx="3.4" ry="2.3" transform="rotate(-15 107.5 153.5)" />
        </g>
      </g>
    </svg>
  );
}

function TarotIcon() {
  const id = useIconPrefix();
  return (
    <svg className="method-icon tarot-icon" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <ellipse id={`${id}-g-0`} cx="1.8" cy="0" rx="1.8" ry="3.1" fill="none" />
        <g id={`${id}-g-I`}>
          <line x1="0.9" y1="-3.1" x2="0.9" y2="3.1" />
          <line x1="0" y1="-3.1" x2="1.8" y2="-3.1" />
          <line x1="0" y1="3.1" x2="1.8" y2="3.1" />
        </g>
        <polyline id={`${id}-g-V`} points="0.2,-3.1 1.9,3.1 3.6,-3.1" fill="none" />
        <g id={`${id}-g-X`}>
          <line x1="0.2" y1="-3.1" x2="3.6" y2="3.1" />
          <line x1="3.6" y1="-3.1" x2="0.2" y2="3.1" />
        </g>
        <path id={`${id}-star-4`} d="M 0 -4 Q 0.65 -0.65 4 0 Q 0.65 0.65 0 4 Q -0.65 0.65 -4 0 Q -0.65 -0.65 0 -4 Z" stroke="none" />
      </defs>
      <g fill="currentColor" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="100" cy="100" r="95" fill="none" strokeWidth="2.2" />
        <circle cx="100" cy="100" r="90.5" fill="none" strokeWidth="1.6" />
        <circle cx="100" cy="100" r="73.5" fill="none" strokeWidth="2.2" />
        <g strokeWidth="1.25">
          <g transform="rotate(0.00 100 100) translate(100 17.75)"><use href={`#${id}-g-0`} x="-1.80" /></g>
          <g transform="rotate(16.36 100 100) translate(100 17.75)"><use href={`#${id}-g-I`} x="-0.90" /></g>
          <g transform="rotate(32.73 100 100) translate(100 17.75)"><use href={`#${id}-g-I`} x="-2.17" /><use href={`#${id}-g-I`} x="0.38" /></g>
          <g transform="rotate(49.09 100 100) translate(100 17.75)"><use href={`#${id}-g-I`} x="-3.45" /><use href={`#${id}-g-I`} x="-0.90" /><use href={`#${id}-g-I`} x="1.65" /></g>
          <g transform="rotate(65.45 100 100) translate(100 17.75)"><use href={`#${id}-g-I`} x="-3.17" /><use href={`#${id}-g-V`} x="-0.62" /></g>
          <g transform="rotate(81.82 100 100) translate(100 17.75)"><use href={`#${id}-g-V`} x="-1.90" /></g>
          <g transform="rotate(98.18 100 100) translate(100 17.75)"><use href={`#${id}-g-V`} x="-3.17" /><use href={`#${id}-g-I`} x="1.38" /></g>
          <g transform="rotate(114.55 100 100) translate(100 17.75)"><use href={`#${id}-g-V`} x="-4.45" /><use href={`#${id}-g-I`} x="0.10" /><use href={`#${id}-g-I`} x="2.65" /></g>
          <g transform="rotate(130.91 100 100) translate(100 17.75)"><use href={`#${id}-g-V`} x="-5.72" /><use href={`#${id}-g-I`} x="-1.17" /><use href={`#${id}-g-I`} x="1.38" /><use href={`#${id}-g-I`} x="3.92" /></g>
          <g transform="rotate(147.27 100 100) translate(100 17.75)"><use href={`#${id}-g-I`} x="-3.17" /><use href={`#${id}-g-X`} x="-0.62" /></g>
          <g transform="rotate(163.64 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-1.90" /></g>
          <g transform="rotate(180.00 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-3.17" /><use href={`#${id}-g-I`} x="1.38" /></g>
          <g transform="rotate(196.36 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-4.45" /><use href={`#${id}-g-I`} x="0.10" /><use href={`#${id}-g-I`} x="2.65" /></g>
          <g transform="rotate(212.73 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-5.72" /><use href={`#${id}-g-I`} x="-1.17" /><use href={`#${id}-g-I`} x="1.38" /><use href={`#${id}-g-I`} x="3.92" /></g>
          <g transform="rotate(229.09 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-5.45" /><use href={`#${id}-g-I`} x="-0.90" /><use href={`#${id}-g-V`} x="1.65" /></g>
          <g transform="rotate(245.45 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-4.17" /><use href={`#${id}-g-V`} x="0.38" /></g>
          <g transform="rotate(261.82 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-5.45" /><use href={`#${id}-g-V`} x="-0.90" /><use href={`#${id}-g-I`} x="3.65" /></g>
          <g transform="rotate(278.18 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-6.73" /><use href={`#${id}-g-V`} x="-2.18" /><use href={`#${id}-g-I`} x="2.37" /><use href={`#${id}-g-I`} x="4.92" /></g>
          <g transform="rotate(294.55 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-8.00" /><use href={`#${id}-g-V`} x="-3.45" /><use href={`#${id}-g-I`} x="1.10" /><use href={`#${id}-g-I`} x="3.65" /><use href={`#${id}-g-I`} x="6.20" /></g>
          <g transform="rotate(310.91 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-5.45" /><use href={`#${id}-g-I`} x="-0.90" /><use href={`#${id}-g-X`} x="1.65" /></g>
          <g transform="rotate(327.27 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-4.17" /><use href={`#${id}-g-X`} x="0.38" /></g>
          <g transform="rotate(343.64 100 100) translate(100 17.75)"><use href={`#${id}-g-X`} x="-5.45" /><use href={`#${id}-g-X`} x="-0.90" /><use href={`#${id}-g-I`} x="3.65" /></g>
        </g>
        <g stroke="none">
          <circle cx="111.71" cy="18.59" r="1.05" />
          <circle cx="134.17" cy="25.18" r="1.05" />
          <circle cx="153.86" cy="37.84" r="1.05" />
          <circle cx="169.21" cy="55.56" r="1.05" />
          <circle cx="178.98" cy="76.91" r="1.05" />
          <circle cx="182.25" cy="100.00" r="1.05" />
          <circle cx="178.98" cy="123.09" r="1.05" />
          <circle cx="169.21" cy="144.44" r="1.05" />
          <circle cx="153.86" cy="162.16" r="1.05" />
          <circle cx="134.17" cy="174.82" r="1.05" />
          <circle cx="111.71" cy="181.41" r="1.05" />
          <circle cx="88.29" cy="181.41" r="1.05" />
          <circle cx="65.83" cy="174.82" r="1.05" />
          <circle cx="46.14" cy="162.16" r="1.05" />
          <circle cx="30.79" cy="144.44" r="1.05" />
          <circle cx="21.02" cy="123.09" r="1.05" />
          <circle cx="17.75" cy="100.00" r="1.05" />
          <circle cx="21.02" cy="76.91" r="1.05" />
          <circle cx="30.79" cy="55.56" r="1.05" />
          <circle cx="46.14" cy="37.84" r="1.05" />
          <circle cx="65.83" cy="25.18" r="1.05" />
          <circle cx="88.29" cy="18.59" r="1.05" />
        </g>
        <rect x="80" y="71" width="40" height="58" rx="3.2" fill="none" strokeWidth="2.1" />
        <circle cx="98.3" cy="100" r="7.0" fill="none" strokeWidth="1.9" />
        <path d="M 100.3 91.0 A 9.0 9.0 0 1 1 100.3 109.0 A 6.8 8.9 0 1 0 100.3 91.0 Z" fill="none" strokeWidth="1.7" />
        <g fill="none" strokeWidth="1.5">
          <line x1="100.0" y1="88.8" x2="100.0" y2="74.2" />
          <line x1="104.3" y1="89.7" x2="110.7" y2="74.2" />
          <line x1="107.9" y1="92.1" x2="116.8" y2="83.2" />
          <line x1="110.3" y1="95.7" x2="116.8" y2="93.0" />
          <line x1="111.2" y1="100.0" x2="116.8" y2="100.0" />
          <line x1="110.3" y1="104.3" x2="116.8" y2="107.0" />
          <line x1="107.9" y1="107.9" x2="116.8" y2="116.8" />
          <line x1="104.3" y1="110.3" x2="110.7" y2="125.8" />
          <line x1="100.0" y1="111.2" x2="100.0" y2="125.8" />
          <line x1="95.7" y1="110.3" x2="89.3" y2="125.8" />
          <line x1="92.1" y1="107.9" x2="83.2" y2="116.8" />
          <line x1="89.7" y1="104.3" x2="83.2" y2="107.0" />
          <line x1="88.8" y1="100.0" x2="83.2" y2="100.0" />
          <line x1="89.7" y1="95.7" x2="83.2" y2="93.0" />
          <line x1="92.1" y1="92.1" x2="83.2" y2="83.2" />
          <line x1="95.7" y1="89.7" x2="89.3" y2="74.2" />
        </g>
        <g fill="none" strokeWidth="1.9">
          <circle cx="100" cy="31.8" r="1.8" />
          <rect x="98.8" y="33.6" width="2.4" height="5.8" rx="0.7" />
          <rect x="93.8" y="39.4" width="12.4" height="2.5" rx="1" />
          <path d="M 97.7 41.9 L 97.7 60.5 L 100 66.0 L 102.3 60.5 L 102.3 41.9 Z" />
          <line x1="100" y1="44.0" x2="100" y2="59.5" strokeWidth="1.35" />
        </g>
        <g fill="none" strokeWidth="1.9">
          <circle cx="146.5" cy="100" r="14.2" />
          <polygon points="146.50,86.50 154.44,110.92 133.66,95.83 159.34,95.83 138.56,110.92" strokeWidth="1.7" />
        </g>
        <g fill="none" strokeWidth="1.9">
          <path d="M 91.2 134.0 L 108.8 134.0 L 108.8 140.0 C 108.8 147.8, 104.2 151.0, 100 151.0 C 95.8 151.0, 91.2 147.8, 91.2 140.0 Z" />
          <line x1="91.5" y1="137.0" x2="108.5" y2="137.0" strokeWidth="1.5" />
          <path d="M 98.4 151.0 C 98.4 158.0, 96.6 164.5, 91.8 168.5 L 108.2 168.5 C 103.4 164.5, 101.6 158.0, 101.6 151.0" />
        </g>
        <path d="M 54.2 71.5 C 52.7 71.5, 52.3 73.6, 52.7 78 C 52.9 80.3, 52.9 82.6, 52.5 84.0 L 50.8 81.5 C 50.1 80.4, 48.8 81.1, 49.4 82.4 L 52.5 88.2 C 52.9 94.7, 53.4 102.0, 52.9 109.5 L 50.7 112.1 C 49.9 113.1, 51.0 114.3, 51.9 113.4 L 53.2 112.1 C 53.4 118.8, 52.9 124.3, 52.9 127.6 C 52.9 129.2, 56.5 129.2, 56.5 127.6 C 56.5 121.6, 56.1 113.2, 56.5 104.8 C 56.8 97.4, 56.3 91.0, 56.5 87.5 L 58.9 84.3 C 59.7 83.2, 58.5 82.1, 57.7 83.1 L 56.3 84.8 C 56.1 80.8, 56.5 76.1, 56.1 73.4 C 55.9 72.0, 55.1 71.5, 54.2 71.5 Z" fill="none" strokeWidth="1.9" />
        <use href={`#${id}-star-4`} x="67" y="61" />
        <use href={`#${id}-star-4`} x="133" y="71" />
        <use href={`#${id}-star-4`} x="67" y="139" />
        <use href={`#${id}-star-4`} x="133" y="129" />
        <g stroke="none">
          <circle cx="81" cy="52" r="1.5" />
          <circle cx="119" cy="52" r="1.5" />
          <circle cx="151" cy="76" r="1.5" />
          <circle cx="149" cy="124" r="1.5" />
          <circle cx="122" cy="147" r="1.5" />
          <circle cx="78" cy="147" r="1.5" />
          <circle cx="51" cy="124" r="1.5" />
          <circle cx="51" cy="75" r="1.5" />
        </g>
      </g>
    </svg>
  );
}
