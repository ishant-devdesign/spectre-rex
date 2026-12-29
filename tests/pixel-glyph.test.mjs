import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generatePixelSeed, MAX_PIXEL_SEED, pixelGlyphCells } from "../src/lib/pixel-glyph.ts";

test("team glyph has exact left-to-right pixel and accent color symmetry", () => {
  for (const seed of [0, 1, 777, 901, 902, 4404, 99999, MAX_PIXEL_SEED]) {
    const cells = pixelGlyphCells(seed, true);
    const coords = new Map(cells.map(p => [`${p.x},${p.y}`, p.blue]));
    assert.ok(cells.length > 0);
    for (const { x, y, blue } of cells) {
      assert.equal(coords.get(`${8-x},${y}`), blue);
    }
    assert.deepEqual(pixelGlyphCells(seed, true), cells);
    const original = pixelGlyphCells(seed);
    assert.deepEqual(cells.map(({x,y})=>({x,y})),original.map(({x,y})=>({x,y})));
    assert.deepEqual(cells.filter(p=>p.x<=4),original.filter(p=>p.x<=4));
  }
});

test("generation returns a valid distinct seed including equality and upper bound", () => {
  assert.equal(generatePixelSeed(0, () => 0), 1);
  assert.equal(generatePixelSeed(MAX_PIXEL_SEED, () => (MAX_PIXEL_SEED + 0.5) / (MAX_PIXEL_SEED+1)), 0);
  for (let i=0; i<100; i++) {
    const seed=generatePixelSeed(i);
    assert.ok(Number.isInteger(seed) && seed>=0 && seed<=MAX_PIXEL_SEED && seed!==i);
  }
});

test("team suppresses all artwork text without touching global discipline card or persisted values", () => {
  const read = path=>readFileSync(new URL(`../${path}`, import.meta.url),"utf8");
  assert.match(read("src/components/cards/GameCard.tsx"), /!teamArtwork && initials/);
  assert.match(read("src/components/cards/GameCard.tsx"), /!teamArtwork && <span/);
  assert.match(read("src/components/cards/GameCard.tsx"), /mirrorAccents=\{teamArtwork\}/);
  assert.match(read("src/app/(site)/studio/page.tsx"), /teamArtwork: true/);
  assert.doesNotMatch(read("src/app/(site)/page.tsx"), /teamArtwork/);
  assert.match(read("src/components/admin/TeamRosterForm.tsx"), /change\(member\.id, \{ seed: generatePixelSeed\(member\.seed\) \}\)/);
  assert.match(read("src/components/admin/TeamRosterForm.tsx"), /Restore saved seed/);
});
