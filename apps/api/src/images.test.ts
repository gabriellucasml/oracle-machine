import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ObjectPatch } from "./schema.js";
import { declaredImageMime, ownedAssetName, safeAssetFile, sniffImage } from "./images.js";

function patch(imageUrl: string) {
  return ObjectPatch.safeParse({
    name: "Rider",
    keywords: ["news"],
    text: "A card.",
    imageUrl,
  });
}

describe("object images", () => {
  it("accepts jpeg, png, gif, and webp bytes and refuses other files", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0xff, 0xd9]);
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(8),
      Buffer.from([0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]),
    ]);
    const gif = Buffer.concat([Buffer.from("GIF89a", "ascii"), Buffer.alloc(6), Buffer.from([0x3b])]);
    const webp = Buffer.alloc(20);
    webp.write("RIFF", 0, "ascii");
    webp.writeUInt32LE(12, 4);
    webp.write("WEBP", 8, "ascii");
    assert.equal(sniffImage(jpeg)?.mime, "image/jpeg");
    assert.equal(sniffImage(png)?.mime, "image/png");
    assert.equal(sniffImage(gif)?.mime, "image/gif");
    assert.equal(sniffImage(webp)?.mime, "image/webp");
    assert.equal(sniffImage(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>")), null);
    assert.equal(sniffImage(Buffer.from("not an image!!")), null);
    assert.equal(declaredImageMime("image/jpg; charset=binary"), "image/jpeg");
  });

  it("keeps stored names inside the assets directory", () => {
    const name = "a".repeat(32) + ".png";
    const file = safeAssetFile(name);
    assert.ok(file?.endsWith(name));
    assert.equal(safeAssetFile(`../${name}`), null);
    assert.equal(safeAssetFile(`${name}/../../etc/passwd`), null);
    assert.equal(safeAssetFile("rider.webp"), null);
    assert.equal(ownedAssetName(`/api/assets/${name}`), name);
    assert.equal(ownedAssetName("/lenormand/01-rider.webp"), null);
    assert.equal(ownedAssetName("/api/assets/../master.key"), null);
  });

  it("allows desk images and http images, and refuses svg and traversal", () => {
    assert.equal(patch("/lenormand/01-rider.webp").success, true);
    assert.equal(patch(`/api/assets/${"ab".repeat(16)}.gif`).success, true);
    assert.equal(patch("https://example.com/card.png").success, true);
    assert.equal(patch("data:image/webp;base64,AAAA").success, true);
    assert.equal(patch("").success, true);
    assert.equal(patch("data:image/svg+xml;base64,PHN2Zy8+").success, false);
    assert.equal(patch("/api/assets/../../data/master.key").success, false);
    assert.equal(patch("//evil.example/a.png").success, false);
    assert.equal(patch("javascript:alert(1)").success, false);
  });
});
