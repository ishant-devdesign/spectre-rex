export const PIXEL_GLYPH_SIZE = 9;
export const MAX_PIXEL_SEED = 2147483647;
export type PixelCell = { x: number; y: number; blue: boolean };

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Preserve the original seeded shape/random sequence. Team artwork mirrors
 * the actual accent colors as well, across the vertical center column. Other
 * card sets retain their original artwork exactly. */
export function pixelGlyphCells(seed: number, mirrorAccents = false): PixelCell[] {
  const rand = mulberry32(seed);
  const out: PixelCell[] = [];
  const half = Math.ceil(PIXEL_GLYPH_SIZE / 2);
  for (let y = 0; y < PIXEL_GLYPH_SIZE; y++) {
    const bits: boolean[] = [];
    for (let x = 0; x < half; x++) bits.push(rand() < 0.58);
    const rowColors = new Map<number, boolean>();
    for (let x = 0; x < PIXEL_GLYPH_SIZE; x++) {
      const mirrorX = PIXEL_GLYPH_SIZE - 1 - x;
      if (!(x < half ? bits[x] : bits[mirrorX])) continue;
      // Still consume every original color draw to keep shapes identical.
      const originalBlue = rand() < 0.075;
      const blue = mirrorAccents && x >= half ? rowColors.get(mirrorX)! : originalBlue;
      rowColors.set(x, blue);
      out.push({ x, y, blue });
    }
  }
  return out;
}

/** Generate a new editable seed on demand; guaranteed distinct from the
 * currently selected seed without a loop or changing any other card field. */
export function generatePixelSeed(current: number, random = Math.random): number {
  const range = MAX_PIXEL_SEED + 1;
  const candidate = Math.floor(random() * range);
  return candidate === current ? (candidate + 1) % range : candidate;
}
