import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { hexagramByBits } from "@oracle/engine";
import { GLOSSES } from "./iching.js";
import { buildCorpus } from "./build.js";

describe("builtin corpus", () => {
  const corpus = buildCorpus();

  it("ships the four desks", () => {
    assert.deepEqual(
      corpus.methods.map((method) => method.slug),
      ["rws-tarot", "lenormand", "iching", "ifa"],
    );
  });

  it("has a full Rider–Waite–Smith deck, with Strength at VIII", () => {
    const cards = corpus.objects.filter((object) => object.methodSlug === "rws-tarot");
    assert.equal(cards.length, 78);
    assert.equal(new Set(cards.map((card) => card.key)).size, 78);
    assert.equal(cards.find((card) => card.key === "major-08")?.name, "Strength");
    assert.equal(cards.find((card) => card.key === "major-11")?.name, "Justice");
    assert.ok(cards.every((card) => card.text.length > 40 && (card.reversedText?.length ?? 0) > 20));
    assert.equal(cards.find((card) => card.key === "major-00")?.assets.imageUrl, "/rws-tarot/00-TheFool.png");
    assert.equal(cards.find((card) => card.key === "major-08")?.assets.imageUrl, "/rws-tarot/08-Strength.png");
    assert.equal(cards.find((card) => card.key === "wands-ace")?.assets.imageUrl, "/rws-tarot/Wands01.png");
    assert.equal(cards.find((card) => card.key === "cups-page")?.assets.imageUrl, "/rws-tarot/Cups11.png");
    assert.equal(cards.find((card) => card.key === "swords-king")?.assets.imageUrl, "/rws-tarot/Swords14.png");
    assert.equal(new Set(cards.map((card) => card.assets.imageUrl)).size, 78);
    const art = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps/web/public/rws-tarot");
    for (const card of cards) {
      const imageUrl = card.assets.imageUrl ?? "";
      assert.match(imageUrl, /^\/rws-tarot\/[A-Za-z0-9-]+\.png$/);
      assert.equal(fs.existsSync(path.join(art, path.basename(imageUrl))), true);
    }
  });

  it("has thirty-six Lenormand cards and does not reverse them", () => {
    const cards = corpus.objects.filter((object) => object.methodSlug === "lenormand");
    const method = corpus.methods.find((item) => item.slug === "lenormand");
    assert.equal(cards.length, 36);
    assert.equal(method?.reversals.supported, false);
    assert.equal(cards.find((card) => card.rank === 1)?.name, "Rider");
    assert.equal(cards.find((card) => card.rank === 36)?.name, "Cross");
    assert.equal(cards.find((card) => card.rank === 1)?.assets.imageUrl, "/lenormand/01-rider.webp");
    assert.equal(cards.find((card) => card.rank === 36)?.assets.imageUrl, "/lenormand/36-cross.webp");
    assert.equal(new Set(cards.map((card) => card.assets.imageUrl)).size, 36);
    const art = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps/web/public/lenormand");
    for (const card of cards) {
      const imageUrl = card.assets.imageUrl ?? "";
      assert.match(imageUrl, /^\/lenormand\/\d{2}-[a-z]+\.webp$/);
      assert.equal(fs.existsSync(path.join(art, path.basename(imageUrl))), true);
    }
  });

  it("maps all 64 hexagrams onto the King Wen geometry, with six distinct line glosses", () => {
    const figures = corpus.objects.filter((object) => object.methodSlug === "iching");
    assert.equal(figures.length, 64);
    const allLines: string[] = [];
    for (const figure of figures) {
      const bits = String(figure.meta.bits);
      const geometry = hexagramByBits(bits);
      assert.equal(geometry.kingWen, figure.rank);
      assert.equal(geometry.english, figure.name);
      const lines = figure.meta.lines as string[];
      assert.equal(lines.length, 6);
      allLines.push(...lines);
    }
    assert.equal(new Set(allLines).size, 384);
    assert.equal(Object.keys(GLOSSES).length, 64);
  });

  it("files 16 principals and all 256 ordered Odù, with the study boundary on each", () => {
    const objects = corpus.objects.filter((object) => object.methodSlug === "ifa");
    const columns = objects.filter((object) => object.meta.role === "column");
    const figures = objects.filter((object) => object.meta.role === "odu");
    assert.equal(columns.length, 16);
    assert.equal(figures.length, 256);
    assert.equal(figures.filter((object) => object.meta.meji === true).length, 16);
    assert.ok(figures.every((object) => object.text.includes("not a consecrated Ifá consultation")));
    assert.equal(objects.find((object) => object.key === "odu-1111-1111")?.name, "Èjì Ogbè");
    assert.equal(objects.find((object) => object.key === "odu-1111-1110")?.name, "Ògbè Ògúndá");
  });
});
