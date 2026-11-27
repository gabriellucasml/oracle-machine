import type { MechanicId, RitualSample, Tradition } from "../types";
import { CoinCup } from "../ritual/CoinCup";
import { GenericCircle } from "../ritual/GenericCircle";
import { LenormandFan } from "../ritual/LenormandFan";
import { OpeleFlick } from "../ritual/OpeleFlick";
import { TarotWash } from "../ritual/TarotWash";
import { YarrowSplit } from "../ritual/YarrowSplit";

export function RitualField({
  onCut,
  busy,
  tradition,
  mechanic,
  pickCount = 3,
}: {
  onCut: (samples: RitualSample[], clientEntropy: string) => void;
  busy: boolean;
  tradition: Tradition | string;
  mechanic: MechanicId;
  pickCount?: number;
}) {
  if (tradition === "tarot") return <TarotWash onCut={onCut} busy={busy} />;
  if (tradition === "lenormand") return <LenormandFan onCut={onCut} busy={busy} pickCount={pickCount} />;
  if (tradition === "iching" && mechanic === "three-coin") return <CoinCup onCut={onCut} busy={busy} />;
  if (tradition === "iching") return <YarrowSplit onCut={onCut} busy={busy} />;
  if (tradition === "ifa") return <OpeleFlick onCut={onCut} busy={busy} />;
  return <GenericCircle onCut={onCut} busy={busy} />;
}
