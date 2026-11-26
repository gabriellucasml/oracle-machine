import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { streamFromLabel } from "@oracle/engine";
import { composeCorpus } from "./corpus.js";
import { resolveCast } from "./resolve.js";
import { buildCorpus } from "./seed/build.js";

const corpus = buildCorpus();

function desk(slug: string) {
  const method = corpus.methods.find((item) => item.slug === slug);
  if (!method) throw new Error(slug);
  return {
    method,
    objects: corpus.objects.filter((object) => object.methodSlug === slug),
  };
}

describe("casts", () => {
  it("deals a tarot spread without replacement", () => {
    const { method, objects } = desk("rws-tarot");
    const spread = method.spreads.find((item) => item.id === "three");
    if (!spread) throw new Error("spread");
    const cast = resolveCast(method, objects, streamFromLabel("tarot-desk"), {
      spread,
      mechanic: "fisher-yates",
      reversals: true,
    });
    assert.equal(cast.draws.length, 3);
    assert.equal(new Set(cast.draws.map((draw) => draw.object.key)).size, 3);
  });

  it("casts six yarrow lines and names a King Wen figure", () => {
    const { method, objects } = desk("iching");
    const spread = method.spreads[0];
    if (!spread) throw new Error("spread");
    const cast = resolveCast(method, objects, streamFromLabel("yarrow-desk"), {
      spread,
      mechanic: "yarrow-stalk",
      reversals: false,
    });
    assert.equal(cast.figure?.kind, "hexagram");
    if (cast.figure?.kind !== "hexagram") return;
    assert.equal(cast.figure.lines.length, 6);
    assert.equal(cast.figure.primary.meta.bits, cast.figure.lines.map((line) => line.bit).join(""));
    const text = composeCorpus({
      methodName: method.name,
      tradition: "iching",
      question: "What is the shape of this?",
      spread,
      draws: cast.draws,
      figure: cast.figure,
    });
    assert.match(text, /yarrow stalks/);
  });

  it("casts an Odù as right column then left column", () => {
    const { method, objects } = desk("ifa");
    const spread = method.spreads[0];
    if (!spread) throw new Error("spread");
    const cast = resolveCast(method, objects, streamFromLabel("ifa-desk"), {
      spread,
      mechanic: "binary-figure",
      reversals: false,
    });
    assert.equal(cast.figure?.kind, "odu");
    if (cast.figure?.kind !== "odu") return;
    assert.equal(cast.figure.marks.length, 8);
    assert.match(cast.figure.compound.text, /not a consecrated Ifá consultation/);
  });
});
